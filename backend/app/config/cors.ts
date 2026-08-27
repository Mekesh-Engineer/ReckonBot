import { env } from './env.js';

/**
 * CORS configuration.
 * Whitelists frontend origins and configures headers for MJPEG stream proxying.
 */
export const corsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean | string) => void
  ) => {
    // Allow non-browser requests (hardware bot, curl, mobile native apps)
    if (!origin) return callback(null, true);

    const configured = env.CORS_ORIGINS.split(',').map((o) => o.trim());
    if (configured.includes(origin) || configured.includes('*')) {
      return callback(null, true);
    }

    // Allow any local LAN origin (192.168.x.x, 10.x.x.x, 172.x.x.x, localhost)
    if (
      env.NODE_ENV === 'development' ||
      /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
        origin
      )
    ) {
      return callback(null, true);
    }

    callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-API-Key',
    'X-Request-ID',
  ],
  exposedHeaders: ['Content-Type', 'X-Request-ID'],
  credentials: true,
  maxAge: 86400,
};

/**
 * Stream-specific CORS headers for MJPEG video proxy.
 * These headers are applied to `/api/bot1/stream` responses.
 */
export const streamCorsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET',
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  'Pragma': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
};
