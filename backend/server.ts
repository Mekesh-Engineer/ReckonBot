import express, { type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { env } from './app/config/env.js';
import { corsOptions } from './app/config/cors.js';
import { botRoutes } from './app/routes/bot.routes.js';
import { errorHandler } from './app/middleware/error.middleware.js';
import { telemetryStore } from './app/services/telemetryStore.service.js';
import { controlManager, type ControlSource } from './app/services/controlManager.service.js';
import { geofenceEngine, type GeoZoneDTO } from './app/services/geofenceEngine.service.js';
import { firestoreAdmin, authAdmin } from './app/config/firebaseAdmin.js';
import { pruneOldTelemetry } from './app/jobs/queue.js';
import { logger } from './app/utils/logger.js';

/* ─────────────────────── Express App ─────────────────────── */
const app = express();
const httpServer = createServer(app);

/* ─────────────────────── Middleware ──────────────────────── */
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

/* ─────────────────────── Routes ─────────────────────────── */
app.use('/api/bot1', botRoutes);

app.get('/healthz', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'reckonbot-gateway', uptime: process.uptime() });
});

/* ─────────────────────── Error Handler ───────────────────── */
app.use(errorHandler);

/* ─────────────────────── Socket.IO ──────────────────────── */
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: corsOptions.origin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 10000,
  pingInterval: 5000,
});

/**
 * Socket.IO Handshake Authentication Middleware
 * Validates Firebase ID Token from client handshake if present.
 */
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token || !authAdmin) {
    socket.data.user = { role: 'operator', isAuthed: false };
    return next();
  }

  try {
    const decoded = await authAdmin.verifyIdToken(token);
    socket.data.user = {
      uid: decoded.uid,
      email: decoded.email,
      role: (decoded.role as string) || (decoded.email === 'admin@reckonbot.com' ? 'admin' : 'operator'),
      isAuthed: true,
    };
    return next();
  } catch {
    socket.data.user = { role: 'viewer', isAuthed: false };
    return next();
  }
});

// Register global ControlManager listener to broadcast real-time status to all clients
controlManager.subscribe((status) => {
  io.to('bot:telemetry').emit('control:status', status);
});

/** Telemetry & Control room: broadcasts at 10Hz to all dashboard consumers */
io.on('connection', (socket: Socket) => {
  logger.info({ socketId: socket.id, user: socket.data.user?.role }, 'Socket.IO client connected');

  // Auto-join the telemetry & control broadcast room
  socket.join('bot:telemetry');

  // Emit current control status on initial connect
  socket.emit('control:status', controlManager.getStatus());

  // Handle mode switch requests (AUTOMATIC <-> MANUAL)
  socket.on('control:set-mode', async (data: { mode: 'AUTOMATIC' | 'MANUAL'; reason?: string }) => {
    try {
      const updatedStatus = await controlManager.setMode(data.mode, data.reason);
      io.to('bot:telemetry').emit('control:mode-change', { mode: updatedStatus.mode, activeController: updatedStatus.activeController });
      socket.emit('control:ack', { status: 'mode_updated', mode: updatedStatus.mode });
    } catch (err) {
      socket.emit('control:error', { error: (err as Error).message });
    }
  });

  // Handle teleoperation movement commands with authoritative arbitration
  socket.on('control:command', async (data: { cmd: string; pwm?: number; source?: ControlSource; timestamp?: string }) => {
    try {
      const result = await controlManager.handleCommand({
        source: data.source || 'BLUETOOTH',
        cmd: data.cmd,
        pwm: data.pwm,
        timestamp: data.timestamp || new Date().toISOString(),
      });
      socket.emit('control:ack', result);
    } catch (err) {
      socket.emit('control:error', { error: (err as Error).message });
    }
  });

  // Handle emergency stop from socket
  socket.on('control:stop', async (data?: { reason?: string }) => {
    try {
      await controlManager.stopCar(data?.reason || 'SOCKET_EMERGENCY_STOP');
      socket.emit('control:ack', { status: 'stopped' });
    } catch (err) {
      socket.emit('control:error', { error: (err as Error).message });
    }
  });

  // Handle horn commands
  socket.on('control:horn', async (data: { activate: boolean; source?: ControlSource }) => {
    try {
      const result = await controlManager.handleCommand({
        source: data.source || 'BLUETOOTH',
        cmd: 'HORN_TRIGGER',
        timestamp: new Date().toISOString(),
      });
      socket.emit('control:ack', { status: 'dispatched', horn: data.activate ? 'on' : 'off', result });
    } catch (err) {
      socket.emit('control:error', { error: (err as Error).message });
    }
  });

  socket.on('disconnect', (reason: string) => {
    logger.debug({ socketId: socket.id, reason }, 'Socket.IO client disconnected');
  });
});

/**
 * 10Hz telemetry broadcast loop.
 * Pushes the latest telemetry snapshot to all connected Socket.IO clients
 * at 100ms intervals (10 updates per second).
 */
let lastBroadcastTimestamp = '';
setInterval(() => {
  const latest = telemetryStore.getLatest();
  if (latest && latest.timestamp !== lastBroadcastTimestamp) {
    io.to('bot:telemetry').emit('telemetry:update', latest);
    lastBroadcastTimestamp = latest.timestamp;
  }
}, 100);

/**
 * Boot-time Firestore preloader for persistent geofence zones & TTL cleanup
 */
async function bootstrapServices() {
  if (firestoreAdmin) {
    try {
      const snapshot = await firestoreAdmin.collection('geofences').get();
      if (!snapshot.empty) {
        const zones = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as GeoZoneDTO[];
        geofenceEngine.setZones(zones);
        logger.info({ count: zones.length }, 'Preloaded persistent geofence zones from Cloud Firestore');
      }
    } catch (err) {
      logger.warn({ error: err }, 'Firestore zone preloader notice: Using default memory zones.');
    }

    // Run initial 7-day TTL telemetry cleanup
    try {
      await pruneOldTelemetry(7);
    } catch {
      // Non-blocking cleanup
    }

    // Schedule 6-hour periodic retention cleanup
    setInterval(async () => {
      await pruneOldTelemetry(7);
    }, 6 * 60 * 60 * 1000);
  }
}

/* ─────────────────────── Start Server ───────────────────── */
bootstrapServices().finally(() => {
  httpServer.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        esp32Drive: `${env.ESP32_DRIVE_IP}:${env.ESP32_DRIVE_PORT}`,
        esp32Cam: `${env.ESP32_CAM_IP}:${env.ESP32_CAM_PORT}`,
      },
      `🤖 ReckonBot Gateway listening on port ${env.PORT}`,
    );
  });
});

export { app, httpServer, io };
