import type { Request, Response, NextFunction } from 'express';
import { controlManager, type ControlSource } from '../services/controlManager.service.js';
import { ValidationError } from '../utils/exceptions.js';
import { logger } from '../utils/logger.js';

export class ControlController {
  /**
   * Dispatches a motion or auxiliary control command through the Authoritative ControlManager.
   */
  static async sendControl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { cmd, pwm, source = 'BLUETOOTH', timestamp, metadata } = req.body as {
        cmd: string;
        pwm?: number;
        source?: ControlSource;
        timestamp?: string;
        metadata?: Record<string, unknown>;
      };

      if (!cmd) {
        throw new ValidationError('Missing required field: cmd');
      }

      const result = await controlManager.handleCommand({
        source,
        cmd,
        pwm,
        timestamp: timestamp || new Date().toISOString(),
        metadata,
      });

      res.status(200).json({
        ...result,
        source,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Retrieves the active authoritative control mode and arbitration status.
   */
  static async getMode(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = controlManager.getStatus();
      res.status(200).json({
        mode: status.mode,
        activeController: status.activeController,
        status,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Switches the authoritative control mode (AUTOMATIC <-> MANUAL) with safe stop.
   */
  static async setMode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { mode, reason } = req.body as { mode: 'AUTOMATIC' | 'MANUAL'; reason?: string };

      if (!mode || (mode !== 'AUTOMATIC' && mode !== 'MANUAL')) {
        throw new ValidationError("Invalid control mode. Must be 'AUTOMATIC' or 'MANUAL'.");
      }

      const updatedStatus = await controlManager.setMode(mode, reason);
      logger.info({ mode, reason }, 'Control mode switched successfully');

      res.status(200).json({
        status: 'success',
        mode: updatedStatus.mode,
        activeController: updatedStatus.activeController,
        controlStatus: updatedStatus,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Returns complete control manager health and arbitration status.
   */
  static async getStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = controlManager.getStatus();
      res.status(200).json(status);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Emergency vehicle stop trigger.
   */
  static async stopCar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { reason = 'REST_API_EMERGENCY_STOP' } = req.body || {};
      await controlManager.stopCar(reason);
      res.status(200).json({ status: 'stopped', reason });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Horn actuation.
   */
  static async sendHorn(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { activate = true, source = 'BLUETOOTH' } = req.body as { activate?: boolean; source?: ControlSource };
      const result = await controlManager.handleCommand({
        source,
        cmd: 'HORN_TRIGGER',
        timestamp: new Date().toISOString(),
      });
      res.json({ status: 'dispatched', horn: activate ? 'on' : 'off', result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Light relay control.
   */
  static async sendLight(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { activate, state, source = 'BLUETOOTH' } = req.body as {
        activate?: boolean;
        state?: 'on' | 'off' | 'toggle';
        source?: ControlSource;
      };

      const cmd =
        state === 'on' || activate === true
          ? 'LIGHT_ON'
          : state === 'off' || activate === false
            ? 'LIGHT_OFF'
            : 'LIGHT_TOGGLE';

      const result = await controlManager.handleCommand({
        source,
        cmd,
        timestamp: new Date().toISOString(),
      });

      res.json({ status: 'dispatched', light: cmd, result });
    } catch (error) {
      next(error);
    }
  }
}
