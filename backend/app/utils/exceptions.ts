/**
 * Custom domain exception classes for the ReckonBot backend gateway.
 * Each extends a base AppError to provide consistent HTTP status codes
 * and structured error payloads for the global error handler.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/** 400 — Invalid command payload or malformed telemetry data */
export class ValidationError extends AppError {
  constructor(message = 'Validation failed') {
    super(message, 400);
  }
}

/** 401 — Missing or expired Firebase Auth ID token */
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

/** 403 — Insufficient role permissions (RBAC violation) */
export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403);
  }
}

/** 404 — Requested bot, zone, or resource not found */
export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404);
  }
}

/** 503 — ESP32 device offline or unreachable */
export class DeviceOfflineError extends AppError {
  constructor(deviceId = 'ESP32 Drive MCU') {
    super(`${deviceId} is offline or unreachable`, 503);
  }
}

/** 409 — Geofence violation (attempting restricted action inside quiet zone) */
export class GeofenceViolationError extends AppError {
  constructor(action = 'Horn activation') {
    super(`${action} blocked: vehicle is inside a restricted quiet zone`, 409);
  }
}

/** 409 — Control arbitration violation (command source conflicts with active control mode) */
export class ControlArbitrationError extends AppError {
  constructor(message = 'Control source rejected: active control mode conflict') {
    super(message, 409);
  }
}

/** 429 — Rate limit exceeded on teleoperation commands */
export class RateLimitError extends AppError {
  constructor(message = 'Too many requests. Please slow down.') {
    super(message, 429);
  }
}
