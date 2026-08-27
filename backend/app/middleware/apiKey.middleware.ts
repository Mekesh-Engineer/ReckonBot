import type { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '../utils/exceptions.js';

/**
 * API Key middleware for edge device (ESP32 MCU) endpoints.
 *
 * Validates the X-API-Key header against the configured device key.
 * This protects telemetry ingestion endpoints from unauthorized access.
 */
export function apiKeyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const apiKey = req.headers['x-api-key'] as string | undefined;
  const expectedKey = process.env.DEVICE_API_KEY || 'reckonbot-device-key';

  if (!apiKey || apiKey !== expectedKey) {
    return next(new AuthenticationError('Invalid or missing X-API-Key'));
  }

  next();
}
