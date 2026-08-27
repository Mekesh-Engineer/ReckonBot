import pino from 'pino';
import { env } from '../config/env.js';

/**
 * Structured Pino logger with JSON format for production
 * and pretty-printed output for development.
 */
export const logger = pino({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  transport:
    env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:HH:MM:ss.l' } }
      : undefined,
  base: { service: 'reckonbot-gateway' },
  timestamp: pino.stdTimeFunctions.isoTime,
});
