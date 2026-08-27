import type { Request, Response, NextFunction } from 'express';
import { geofenceEngine, type GeoZoneDTO } from '../services/geofenceEngine.service.js';
import { ValidationError } from '../utils/exceptions.js';

import { deviceClient } from '../services/deviceClient.service.js';

export class GeofenceController {
  static getZones(_req: Request, res: Response): void {
    const rawZones = geofenceEngine.getZones();
    res.json({
      botId: 'bot1',
      version: Math.floor(Date.now() / 1000),
      count: rawZones.length,
      zones: rawZones.map((z: any) => ({
        id: z.id || 'zone',
        name: z.name || 'Zone',
        lat: z.shape?.center?.latitude ?? z.lat ?? 0,
        lon: z.shape?.center?.longitude ?? z.lon ?? 0,
        radiusM: z.shape?.radiusM ?? z.radiusM ?? 50,
        speedLimitPWM: z.speedLimitPWM ?? 100,
        isQuietZone: Boolean(z.isQuietZone),
        isRestricted: Boolean(z.isRestricted),
      })),
    });
  }

  static async updateZones(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const payload = req.body;
      const zones = Array.isArray(payload) ? payload : Array.isArray(payload?.zones) ? payload.zones : null;
      if (!zones) {
        throw new ValidationError('Zones payload must be an array or contain a zones array');
      }
      geofenceEngine.setZones(zones);

      // Asynchronously push dynamic geofence configuration to the physical ESP32 DevKit
      const mcuSynced = await deviceClient.syncGeofences(zones);

      res.json({
        status: 'updated',
        count: zones.length,
        mcuSynced,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  static evaluatePoint(req: Request, res: Response, next: NextFunction): void {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        throw new ValidationError('Invalid lat or lon query parameters');
      }
      const result = geofenceEngine.evaluate(lat, lon);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}
