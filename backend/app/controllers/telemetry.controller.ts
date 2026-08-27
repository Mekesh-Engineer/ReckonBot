import type { Request, Response, NextFunction } from 'express';
import { telemetryStore, type TelemetrySnapshot } from '../services/telemetryStore.service.js';
import { sseBroker } from '../services/sseBroker.service.js';
import { geofenceEngine } from '../services/geofenceEngine.service.js';
import { enqueueTelemetryBatch, enqueueIncident } from '../jobs/queue.js';
import { ValidationError } from '../utils/exceptions.js';

let pendingBatch: TelemetrySnapshot[] = [];
let lastFlush = Date.now();

export class TelemetryController {
  /**
   * Ingests 10Hz telemetry payload from ESP32 DevKit.
   */
  static ingest(req: Request, res: Response, next: NextFunction): void {
    try {
      const snapshot = req.body as TelemetrySnapshot;

      if (!snapshot.botId || !snapshot.timestamp) {
        throw new ValidationError('Missing required fields: botId, timestamp');
      }

      // 1. Evaluate Geofence state dynamically
      const lat = snapshot.gps?.latitude || 0;
      const lon = snapshot.gps?.longitude || 0;
      const geoResult = geofenceEngine.evaluate(lat, lon);

      snapshot.geofence = {
        insideRestrictedZone: geoResult.insideRestrictedZone,
        nearestZoneName: geoResult.nearestZoneName,
        distanceToZoneM: geoResult.distanceToZoneM,
        isHornBlocked: geoResult.isHornBlocked,
      };

      // 2. Ingest into in-memory store
      telemetryStore.ingest(snapshot);

      // 3. Broadcast to connected SSE subscribers
      sseBroker.broadcast('telemetry', snapshot);

      // 4. Batch for async Firestore archival
      pendingBatch.push(snapshot);
      const now = Date.now();
      if (pendingBatch.length >= 20 || now - lastFlush > 5000) {
        enqueueTelemetryBatch([...pendingBatch]);
        pendingBatch = [];
        lastFlush = now;
      }

      // 5. Automatic safety incident recording on threshold breach
      if (snapshot.ultrasonic.distanceCm < 20 || (snapshot.motors.leftPWM === 0 && snapshot.ultrasonic.isObstacleDetected)) {
        enqueueIncident({
          botId: snapshot.botId,
          timestamp: snapshot.timestamp,
          type: 'AUTO_BRAKE',
          severity: 'CRITICAL',
          description: `Ultrasonic emergency auto-brake triggered at ${snapshot.ultrasonic.distanceCm}cm.`,
          telemetrySnapshot: {
            lat: snapshot.gps.latitude,
            lon: snapshot.gps.longitude,
            speedKmh: snapshot.gps.speedKmh,
            obstacleDistanceCm: snapshot.ultrasonic.distanceCm,
          },
          resolved: false,
        });
      }

      res.status(200).json({ status: 'ingested', bufferSize: telemetryStore.getBufferSize() });
    } catch (error) {
      next(error);
    }
  }

  static getLatest(_req: Request, res: Response): void {
    const latest = telemetryStore.getLatest();
    if (!latest) {
      res.status(204).json({ message: 'No telemetry received yet' });
      return;
    }
    res.json(latest);
  }

  static getBuffer(_req: Request, res: Response): void {
    res.json({
      count: telemetryStore.getBufferSize(),
      snapshots: telemetryStore.getBuffer(),
    });
  }

  static streamEvents(req: Request, res: Response): void {
    sseBroker.addClient(req, res);
  }

  static getHealth(_req: Request, res: Response): void {
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      sseClients: sseBroker.getClientCount(),
      telemetryBufferSize: telemetryStore.getBufferSize(),
      timestamp: new Date().toISOString(),
    });
  }
}
