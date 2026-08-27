import type { Request, Response, NextFunction } from 'express';
import { authAdmin } from '../config/firebaseAdmin.js';
import { AuthenticationError, ForbiddenError } from '../utils/exceptions.js';
import { logger } from '../utils/logger.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role?: string;
  };
}

/**
 * Middleware to authenticate requests using Firebase Auth ID tokens.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Missing or malformed Authorization header'));
  }

  const idToken = authHeader.split('Bearer ')[1]!;

  if (!authAdmin) {
    // If Admin SDK is not configured in local environment, allow pass-through in development
    if (process.env.NODE_ENV === 'development') {
      req.user = { uid: 'dev-admin-user', email: 'admin@reckonbot.com', role: 'admin' };
      return next();
    }
    return next(new AuthenticationError('Authentication provider unavailable'));
  }

  try {
    const decodedToken = await authAdmin.verifyIdToken(idToken);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      role: (decodedToken.role as string) || (decodedToken.email === 'admin@reckonbot.com' ? 'admin' : 'viewer'),
    };
    next();
  } catch (error) {
    logger.warn({ error }, 'Failed to verify Firebase ID token');
    next(new AuthenticationError('Invalid or expired Firebase ID token'));
  }
}

/**
 * Middleware to enforce Admin role.
 */
export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ForbiddenError('Admin privileges required'));
  }
  next();
}
