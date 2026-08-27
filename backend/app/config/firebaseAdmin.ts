import admin from 'firebase-admin';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let app: admin.app.App | null = null;

try {
  if (admin.apps.length > 0) {
    app = admin.apps[0]!;
  } else if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    // Format private key handling escaped newlines from environment strings
    const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    app = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
      projectId: env.FIREBASE_PROJECT_ID,
    });
    logger.info({ projectId: env.FIREBASE_PROJECT_ID }, 'Firebase Admin SDK initialized with Service Account');
  } else {
    // Fallback to ADC (Application Default Credentials) or Project ID
    app = admin.initializeApp({
      projectId: env.FIREBASE_PROJECT_ID || 'reckonbot',
    });
    logger.info({ projectId: env.FIREBASE_PROJECT_ID }, 'Firebase Admin SDK initialized with default credentials');
  }
} catch (error) {
  logger.warn({ error }, 'Failed to initialize Firebase Admin SDK. Operating in standalone gateway mode.');
}

export const firebaseAdmin = app;
export const firestoreAdmin = app ? admin.firestore(app) : null;
export const authAdmin = app ? admin.auth(app) : null;
