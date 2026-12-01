import { z } from 'zod';
import dotenv from 'dotenv';

import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env')) {
  dotenv.config({ path: '.env' });
} else if (fs.existsSync('backend/.env')) {
  dotenv.config({ path: 'backend/.env' });
} else if (fs.existsSync('../backend/.env')) {
  dotenv.config({ path: '../backend/.env' });
} else {
  dotenv.config();
}

/**
 * Zod-validated environment variable schema.
 * Ensures all required configuration is present at boot time.
 */
const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),

  // Redis (BullMQ + Pub/Sub + Rate Limiting)
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  // Firebase Admin SDK
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),

  // ESP32 Edge Device Networking
  DEVICE_API_KEY: z.string().min(4).default('reckonbot-secret-key-2026'),
  ESP32_DRIVE_IP: z.string().default('10.105.234.166'),
  ESP32_DRIVE_PORT: z.coerce.number().default(80),
  ESP32_CAM_IP: z.string().default('10.15.190.221'),
  ESP32_CAM_PORT: z.coerce.number().default(81),

  // CORS
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  // AI Microservice
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env: Env = parsed.data;
