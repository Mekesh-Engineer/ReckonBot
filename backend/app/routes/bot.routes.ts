import { Router } from 'express';
import type { Request, Response } from 'express';
import { TelemetryController } from '../controllers/telemetry.controller.js';
import { ControlController } from '../controllers/control.controller.js';
import { GeofenceController } from '../controllers/geofence.controller.js';
import { HardwareController } from '../controllers/hardware.controller.js';
import { AIController } from '../controllers/ai.controller.js';
import { apiKeyMiddleware } from '../middleware/apiKey.middleware.js';
import { logger } from '../utils/logger.js';

export const botRoutes = Router();

/**
 * Hardware Multi-Device Diagnostics & Status Overview
 */
botRoutes.get('/hardware/status', HardwareController.getStatus);
botRoutes.post('/hardware/reconnect', HardwareController.reconnectDevice);

/**
 * AI Model Management & Perception Endpoints
 */
botRoutes.get('/ai/models', AIController.getModels);
botRoutes.post('/ai/models/active', AIController.setActiveModel);
botRoutes.get('/ai/events', AIController.getEvents);
botRoutes.post('/ai/events', AIController.logEvent);
botRoutes.post('/ai/detection/start', AIController.startDetection);
botRoutes.post('/ai/detection/pause', AIController.pauseDetection);
botRoutes.post('/ai/detection/resume', AIController.resumeDetection);
botRoutes.post('/ai/detection/stop', AIController.stopDetection);
botRoutes.get('/ai/detection/status', AIController.getDetectionStatus);

/**
 * 10Hz Telemetry Ingestion (ESP32 DevKit)
 */
botRoutes.post('/telemetry', apiKeyMiddleware, TelemetryController.ingest);

/**
 * Server-Sent Events stream for telemetry
 */
botRoutes.get('/events', TelemetryController.streamEvents);

/**
 * Latest snapshot query
 */
botRoutes.get('/latest', TelemetryController.getLatest);

/**
 * Rolling 50-sample telemetry buffer
 */
botRoutes.get('/buffer', TelemetryController.getBuffer);

/**
 * Authoritative Teleoperation & Control Arbitration
 */
botRoutes.post('/control', ControlController.sendControl);
botRoutes.get('/control/mode', ControlController.getMode);
botRoutes.post('/control/mode', ControlController.setMode);
botRoutes.get('/control/status', ControlController.getStatus);
botRoutes.post('/control/stop', ControlController.stopCar);

/**
 * Horn actuation
 */
botRoutes.post('/horn', ControlController.sendHorn);

/**
 * Light relay control
 */
botRoutes.post('/light', ControlController.sendLight);

/**
 * Geofence zones management & evaluation
 */
botRoutes.get('/geofence', GeofenceController.getZones);
botRoutes.post('/geofence', GeofenceController.updateZones);
botRoutes.get('/geofence/eval', GeofenceController.evaluatePoint);

/**
 * Health check endpoint
 */
botRoutes.get('/health', TelemetryController.getHealth);

/**
 * ESP32-CAM MJPEG Stream Proxy
 */
botRoutes.get('/stream', async (req: Request, res: Response) => {
  const camUrl = `http://${process.env.ESP32_CAM_IP || '192.168.1.51'}:${process.env.ESP32_CAM_PORT || 81}/stream`;

  try {
    const { default: axios } = await import('axios');
    const upstream = await axios.get(camUrl, {
      responseType: 'stream',
      timeout: 10000,
    });

    res.writeHead(200, {
      'Content-Type': String(upstream.headers['content-type'] || 'multipart/x-mixed-replace; boundary=123456789000000000000987654321'),
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });

    upstream.data.pipe(res);

    req.on('close', () => {
      upstream.data.destroy();
    });
  } catch {
    logger.warn('ESP32-CAM upstream stream unreachable');
    res.status(503).json({ error: 'Camera stream unavailable' });
  }
});
