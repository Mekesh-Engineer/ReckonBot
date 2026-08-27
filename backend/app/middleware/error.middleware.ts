import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/exceptions.js';
import { logger } from '../utils/logger.js';

/**
 * Global error handler middleware.
 * Catches all unhandled errors and returns RFC 7807 Problem Details JSON.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    logger.warn(
      { statusCode: err.statusCode, message: err.message },
      'Operational error',
    );

    res.status(err.statusCode).json({
      type: 'about:blank',
      title: err.message,
      status: err.statusCode,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // Unexpected / programming error
  logger.error({ err }, 'Unexpected server error');

  res.status(500).json({
    type: 'about:blank',
    title: 'Internal Server Error',
    status: 500,
    detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    timestamp: new Date().toISOString(),
  });
}
