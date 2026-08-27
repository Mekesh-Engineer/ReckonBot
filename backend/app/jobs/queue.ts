import { Queue, Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { firestoreAdmin } from '../config/firebaseAdmin.js';
import { logger } from '../utils/logger.js';
import type { TelemetrySnapshot } from '../services/telemetryStore.service.js';

let redisClient: Redis | null = null;
let telemetryQueue: Queue | null = null;
let incidentQueue: Queue | null = null;
let isRedisAvailable = false;

try {
  redisClient = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => {
      if (times > 3) {
        logger.warn('Redis unavailable after 3 attempts. Disabling background queue workers.');
        return null;
      }
      return Math.min(times * 200, 1000);
    },
  });

  redisClient.on('connect', () => {
    isRedisAvailable = true;
    logger.info('Connected to Redis for BullMQ async archival');
  });

  redisClient.on('error', (err) => {
    isRedisAvailable = false;
    logger.warn({ error: err.message }, 'Redis connection notice. Operating in memory buffer mode.');
  });

  telemetryQueue = new Queue('telemetry-archive', { connection: redisClient });
  incidentQueue = new Queue('incident-logger', { connection: redisClient });

  // Initialize background workers if Redis is available
  new Worker(
    'telemetry-archive',
    async (job: Job<{ batch: TelemetrySnapshot[] }>) => {
      if (!firestoreAdmin) return;
      const { batch } = job.data;
      if (!batch || batch.length === 0) return;

      try {
        const bulkWriter = firestoreAdmin.bulkWriter();
        for (const snap of batch) {
          const docRef = firestoreAdmin.collection('telemetry').doc(`${snap.botId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
          bulkWriter.set(docRef, snap);
        }
        await bulkWriter.close();
        logger.debug({ count: batch.length }, 'Archived telemetry batch to Cloud Firestore');
      } catch (error) {
        logger.error({ error }, 'Failed to flush telemetry batch to Firestore');
      }
    },
    { connection: redisClient, concurrency: 2 },
  );

  new Worker(
    'incident-logger',
    async (job: Job<{ incident: unknown }>) => {
      if (!firestoreAdmin) return;
      try {
        await firestoreAdmin.collection('incidents').add(job.data.incident as Record<string, unknown>);
        logger.info('Safety incident recorded to Cloud Firestore');
      } catch (error) {
        logger.error({ error }, 'Failed to record incident to Firestore');
      }
    },
    { connection: redisClient },
  );
} catch (error) {
  logger.warn({ error }, 'BullMQ initialization notice: Queue workers not active.');
}

/**
 * Enqueue a batch of telemetry snapshots for async archival.
 */
export async function enqueueTelemetryBatch(batch: TelemetrySnapshot[]): Promise<void> {
  if (isRedisAvailable && telemetryQueue) {
    try {
      await telemetryQueue.add('archive-batch', { batch }, { removeOnComplete: true, removeOnFail: 100 });
      return;
    } catch {
      // Redis push failed, fallback to direct Firestore batch
    }
  }

  // Fallback direct write if Firestore is available
  if (firestoreAdmin && batch.length > 0) {
    try {
      const batchRef = firestoreAdmin.batch();
      for (const snap of batch.slice(0, 10)) { // limit inline burst
        const docRef = firestoreAdmin.collection('telemetry').doc(`${snap.botId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
        batchRef.set(docRef, snap);
      }
      await batchRef.commit();
    } catch (e) {
      logger.debug({ error: e }, 'Direct Firestore write notice');
    }
  }
}

/**
 * Enqueue a safety incident.
 */
export async function enqueueIncident(incident: unknown): Promise<void> {
  if (isRedisAvailable && incidentQueue) {
    try {
      await incidentQueue.add('log-incident', { incident }, { removeOnComplete: true });
      return;
    } catch {
      // Fall through to direct write
    }
  }

  if (firestoreAdmin) {
    try {
      await firestoreAdmin.collection('incidents').add(incident as Record<string, unknown>);
    } catch (e) {
      logger.debug({ error: e }, 'Direct incident write notice');
    }
  }
}

/**
 * Prune raw telemetry snapshots older than 7 days from Cloud Firestore (TTL Enforcement).
 */
export async function pruneOldTelemetry(retentionDays = 7): Promise<number> {
  if (!firestoreAdmin) return 0;
  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
  try {
    const oldDocs = await firestoreAdmin
      .collection('telemetry')
      .where('timestamp', '<', cutoffDate)
      .limit(100)
      .get();

    if (oldDocs.empty) return 0;

    const bulkWriter = firestoreAdmin.bulkWriter();
    for (const docSnap of oldDocs.docs) {
      bulkWriter.delete(docSnap.ref);
    }
    await bulkWriter.close();
    logger.info({ prunedCount: oldDocs.size, cutoffDate }, 'Pruned historical telemetry records beyond TTL');
    return oldDocs.size;
  } catch (error) {
    logger.warn({ error }, 'Failed to prune old telemetry snapshots');
    return 0;
  }
}
