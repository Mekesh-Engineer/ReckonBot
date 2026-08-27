import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { GeoZone } from '@/shared/types';
import type { IncidentDTO } from '@/shared/schemas/incident.schema';
import type { SafetyConfigurationDTO } from '@/shared/schemas/config.schema';

export interface FirestoreIncident extends IncidentDTO {}

class FirestoreService {
  /**
   * Subscribe to real-time incident updates from /incidents
   */
  subscribeToIncidents(
    callback: (incidents: FirestoreIncident[]) => void,
    maxLimit = 50
  ): Unsubscribe {
    try {
      const q = query(
        collection(db, 'incidents'),
        orderBy('timestamp', 'desc'),
        limit(maxLimit)
      );

      return onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })) as FirestoreIncident[];
          callback(items);
        },
        (error) => {
          console.warn('Firestore incidents subscription notice:', error);
          callback([]);
        }
      );
    } catch (err) {
      console.warn('Firestore subscription init notice:', err);
      return () => {};
    }
  }

  /**
   * Mark an incident as resolved
   */
  async resolveIncident(incidentId: string, resolvedBy = 'Admin Operator'): Promise<void> {
    try {
      const docRef = doc(db, 'incidents', incidentId);
      await updateDoc(docRef, {
        resolved: true,
        resolvedAt: new Date().toISOString(),
        resolvedBy,
      });
    } catch (err) {
      console.warn('Failed to update incident in Firestore:', err);
    }
  }

  /**
   * Subscribe to real-time geofence perimeters from /geofences
   */
  subscribeToGeofences(callback: (zones: GeoZone[]) => void): Unsubscribe {
    try {
      const q = query(collection(db, 'geofences'));
      return onSnapshot(
        q,
        (snapshot) => {
          if (!snapshot.empty) {
            const zones = snapshot.docs.map((docSnap) => ({
              id: docSnap.id,
              ...docSnap.data(),
            })) as GeoZone[];
            callback(zones);
          } else {
            callback([]);
          }
        },
        (error) => {
          console.warn('Firestore geofences subscription notice:', error);
          callback([]);
        }
      );
    } catch (err) {
      console.warn('Firestore geofence subscription init notice:', err);
      return () => {};
    }
  }

  /**
   * Save or update a geofence zone in Firestore
   */
  async saveGeofence(zone: GeoZone): Promise<void> {
    try {
      const docRef = doc(db, 'geofences', zone.id);
      await setDoc(docRef, {
        ...zone,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Failed to save geofence to Firestore:', err);
    }
  }

  /**
   * Delete a geofence zone from Firestore
   */
  async deleteGeofence(zoneId: string): Promise<void> {
    try {
      const docRef = doc(db, 'geofences', zoneId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Failed to delete geofence from Firestore:', err);
    }
  }

  /**
   * Subscribe to system safety configurations from /configurations/{botId}
   */
  subscribeToConfiguration(
    botId: string,
    callback: (config: SafetyConfigurationDTO | null) => void
  ): Unsubscribe {
    try {
      const docRef = doc(db, 'configurations', botId);
      return onSnapshot(
        docRef,
        (docSnap) => {
          if (docSnap.exists()) {
            callback(docSnap.data() as SafetyConfigurationDTO);
          } else {
            callback(null);
          }
        },
        (error) => {
          console.warn('Firestore configuration subscription notice:', error);
          callback(null);
        }
      );
    } catch (err) {
      console.warn('Firestore configuration subscription init notice:', err);
      return () => {};
    }
  }

  /**
   * Save safety configuration to Firestore
   */
  async saveConfiguration(botId: string, config: SafetyConfigurationDTO): Promise<void> {
    try {
      const docRef = doc(db, 'configurations', botId);
      await setDoc(docRef, {
        ...config,
        botId,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Failed to save configuration to Firestore:', err);
    }
  }

  /**
   * Query historical telemetry snapshots for reporting & CSV/JSON compliance export
   */
  async queryHistoricalTelemetry(
    botId: string,
    maxRecords = 500
  ): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'telemetry'),
        where('botId', '==', botId),
        orderBy('timestamp', 'desc'),
        limit(maxRecords)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((docSnap) => docSnap.data());
    } catch (err) {
      console.warn('Firestore historical telemetry query notice:', err);
      return [];
    }
  }

  /**
   * Synchronize authenticated operator profile metadata to /users/{userId}
   */
  async syncUserProfile(
    userId: string,
    data: { name: string; email: string; avatarUrl?: string; role?: string }
  ): Promise<void> {
    try {
      const docRef = doc(db, 'users', userId);
      await setDoc(
        docRef,
        {
          id: userId,
          name: data.name,
          email: data.email,
          avatarUrl: data.avatarUrl || null,
          role: data.role || 'operator',
          lastLoginAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Failed to sync user profile to Firestore:', err);
    }
  }
}

export const firestoreService = new FirestoreService();
