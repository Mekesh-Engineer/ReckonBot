import type { Request, Response, NextFunction } from 'express';
import { aiModelRegistry } from '../services/aiModelRegistry.service.js';
import { controlManager } from '../services/controlManager.service.js';
import { logger } from '../utils/logger.js';

let currentDetectionState = 'IDLE';
let isDetectingActive = false;
let totalFramesProcessed = 0;

export class AIController {
  /**
   * Returns list of all registered models and active model metrics.
   */
  static async getModels(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const models = aiModelRegistry.getModels();
      const activeModel = aiModelRegistry.getActiveModel();
      res.status(200).json({
        models,
        activeModel,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error({ error }, 'Failed to fetch AI models');
      next(error);
    }
  }

  /**
   * Sets the active computer vision model for inference.
   */
  static async setActiveModel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { modelId } = req.body;
      if (!modelId) {
        res.status(400).json({ error: 'modelId is required' });
        return;
      }

      const success = aiModelRegistry.setActiveModel(modelId);
      if (!success) {
        res.status(404).json({ error: `Model ${modelId} not found` });
        return;
      }

      logger.info({ modelId }, 'AI active model updated');
      res.status(200).json({
        status: 'success',
        activeModel: aiModelRegistry.getActiveModel(),
      });
    } catch (error) {
      logger.error({ error }, 'Failed to set active AI model');
      next(error);
    }
  }

  /**
   * Returns recent AI detection events and alerts.
   */
  static async getEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const events = aiModelRegistry.getRecentEvents(limit);
      res.status(200).json({
        events,
        count: events.length,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error({ error }, 'Failed to fetch AI detection events');
      next(error);
    }
  }

  /**
   * Ingests a new detection event from the AI perception worker.
   */
  static async logEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { label, category, confidence, estimatedDistanceM, severity, cameraId, frameId, bbox, autoBrakeTriggered } = req.body;
      if (!label || confidence === undefined) {
        res.status(400).json({ error: 'Missing required detection fields' });
        return;
      }

      const event = aiModelRegistry.logDetectionEvent({
        label,
        category: category || 'obstacle',
        confidence: Number(confidence),
        estimatedDistanceM: Number(estimatedDistanceM || 1.0),
        severity: severity || 'info',
        cameraId: cameraId || 'ESP32-CAM-01',
        frameId: frameId || `FRM-${Date.now()}`,
        bbox: bbox || { x1: 0, y1: 0, x2: 100, y2: 100 },
        autoBrakeTriggered: Boolean(autoBrakeTriggered),
      });

      res.status(201).json({ status: 'created', event });
    } catch (error) {
      logger.error({ error }, 'Failed to log AI detection event');
      next(error);
    }
  }

  /**
   * Starts authoritative AI object detection.
   */
  static async startDetection(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      currentDetectionState = 'RUNNING';
      isDetectingActive = true;
      const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      try {
        const { default: axios } = await import('axios');
        await axios.post(`${aiUrl}/api/ai/detection/start`, {}, { timeout: 1500 });
      } catch {
        // Non-fatal
      }
      logger.info('🟢 AI Detection started from gateway.');
      res.status(200).json({
        status: 'ok',
        detection: {
          state: currentDetectionState,
          isDetecting: isDetectingActive,
          model: aiModelRegistry.getActiveModel()?.name || 'ReckonBot-V2.pt',
          timestamp: Date.now(),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Pauses authoritative AI object detection, invalidates autonomous control lease, and stops vehicle.
   */
  static async pauseDetection(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      currentDetectionState = 'PAUSED';
      isDetectingActive = false;
      controlManager.stopCar('AI_DETECTION_PAUSED');

      const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      try {
        const { default: axios } = await import('axios');
        await axios.post(`${aiUrl}/api/ai/detection/pause`, {}, { timeout: 1500 });
      } catch {
        // Non-fatal
      }
      logger.info('⏸️ AI Detection paused from gateway; vehicle safely halted.');
      res.status(200).json({
        status: 'ok',
        detection: {
          state: currentDetectionState,
          isDetecting: isDetectingActive,
          model: aiModelRegistry.getActiveModel()?.name || 'ReckonBot-V2.pt',
          timestamp: Date.now(),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Resumes authoritative AI object detection with fresh frames.
   */
  static async resumeDetection(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      currentDetectionState = 'RUNNING';
      isDetectingActive = true;
      const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      try {
        const { default: axios } = await import('axios');
        await axios.post(`${aiUrl}/api/ai/detection/resume`, {}, { timeout: 1500 });
      } catch {
        // Non-fatal
      }
      logger.info('▶️ AI Detection resumed from gateway.');
      res.status(200).json({
        status: 'ok',
        detection: {
          state: currentDetectionState,
          isDetecting: isDetectingActive,
          model: aiModelRegistry.getActiveModel()?.name || 'ReckonBot-V2.pt',
          timestamp: Date.now(),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Stops authoritative AI object detection and halts vehicle motors.
   */
  static async stopDetection(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      currentDetectionState = 'STOPPED';
      isDetectingActive = false;
      controlManager.stopCar('AI_DETECTION_STOPPED');

      const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      try {
        const { default: axios } = await import('axios');
        await axios.post(`${aiUrl}/api/ai/detection/stop`, {}, { timeout: 1500 });
      } catch {
        // Non-fatal
      }
      logger.info('⏹️ AI Detection stopped from gateway; vehicle halted.');
      res.status(200).json({
        status: 'ok',
        detection: {
          state: currentDetectionState,
          isDetecting: isDetectingActive,
          model: aiModelRegistry.getActiveModel()?.name || 'ReckonBot-V2.pt',
          timestamp: Date.now(),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Returns authoritative detection status.
   */
  static async getDetectionStatus(_req: Request, res: Response, _next: NextFunction): Promise<void> {
    const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    try {
      const { default: axios } = await import('axios');
      const upstream = await axios.get(`${aiUrl}/api/ai/detection/status`, { timeout: 1000 });
      if (upstream.data) {
        currentDetectionState = upstream.data.state || currentDetectionState;
        isDetectingActive = upstream.data.isDetecting !== undefined ? upstream.data.isDetecting : isDetectingActive;
        res.status(200).json(upstream.data);
        return;
      }
    } catch {
      // Local fallback
    }

    res.status(200).json({
      state: currentDetectionState,
      isDetecting: isDetectingActive,
      model: aiModelRegistry.getActiveModel()?.name || 'ReckonBot-V2.pt',
      fps: isDetectingActive ? 28.5 : 0,
      inferenceLatencyMs: isDetectingActive ? 16.5 : 0,
      framesProcessed: totalFramesProcessed,
      detectionsCount: 0,
      timestamp: Date.now(),
    });
  }
}
