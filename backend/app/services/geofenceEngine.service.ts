import { haversineDistance } from '../utils/haversine.js';
import { logger } from '../utils/logger.js';

export interface GeoZoneDTO {
  id: string;
  name: string;
  shape:
    | { type: 'circle'; center: { latitude: number; longitude: number }; radiusM: number }
    | { type: 'polygon'; points: Array<{ latitude: number; longitude: number }> };
  speedLimitPWM: number;
  isQuietZone: boolean;
  isRestricted: boolean;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GeofenceEvaluationResult {
  insideRestrictedZone: boolean;
  nearestZoneName: string;
  distanceToZoneM: number;
  isHornBlocked: boolean;
  speedLimitPWM: number;
}

class GeofenceEngineService {
  private zones: GeoZoneDTO[] = [
    {
      id: 'zone-1',
      name: 'KEC Academic Quiet Zone (EEE/EIE)',
      shape: {
        type: 'circle',
        center: { latitude: 11.274361, longitude: 77.607455 },
        radiusM: 70,
      },
      speedLimitPWM: 100,
      isQuietZone: true,
      isRestricted: true,
      color: 'var(--sys-amber)',
    },
    {
      id: 'zone-2',
      name: 'KEC High-Voltage Testing Lab',
      shape: {
        type: 'circle',
        center: { latitude: 11.273600, longitude: 77.606800 },
        radiusM: 60,
      },
      speedLimitPWM: 0,
      isQuietZone: false,
      isRestricted: true,
      color: 'var(--sys-cyan)',
    },
  ];

  setZones(newZones: GeoZoneDTO[]): void {
    this.zones = newZones;
    logger.info({ count: newZones.length }, 'Geofence zones updated in engine');
  }

  getZones(): GeoZoneDTO[] {
    return [...this.zones];
  }

  /**
   * Evaluates current vehicle GPS coordinates against all defined geofences.
   */
  evaluate(lat: number, lon: number): GeofenceEvaluationResult {
    if (lat === 0 && lon === 0) {
      return {
        insideRestrictedZone: false,
        nearestZoneName: 'None (No Fix)',
        distanceToZoneM: 999,
        isHornBlocked: false,
        speedLimitPWM: 255,
      };
    }

    let minDistance = Number.POSITIVE_INFINITY;
    let nearestZone: GeoZoneDTO | null = null;
    let isInsideAnyRestricted = false;
    let isHornBlocked = false;
    let minSpeedLimitPWM = 255;

    for (const zone of this.zones) {
      if (zone.shape.type === 'circle') {
        const dist = haversineDistance(
          lat,
          lon,
          zone.shape.center.latitude,
          zone.shape.center.longitude,
        );

        if (dist < minDistance) {
          minDistance = dist;
          nearestZone = zone;
        }

        if (dist <= zone.shape.radiusM) {
          if (zone.isRestricted) {
            isInsideAnyRestricted = true;
            minSpeedLimitPWM = Math.min(minSpeedLimitPWM, zone.speedLimitPWM);
          }
          if (zone.isQuietZone) {
            isHornBlocked = true;
          }
        }
      } else if (zone.shape.type === 'polygon') {
        const isInside = this.pointInPolygon(lat, lon, zone.shape.points);
        const polyCenter = this.polygonCentroid(zone.shape.points);
        const dist = haversineDistance(lat, lon, polyCenter.latitude, polyCenter.longitude);

        if (dist < minDistance) {
          minDistance = dist;
          nearestZone = zone;
        }

        if (isInside) {
          if (zone.isRestricted) {
            isInsideAnyRestricted = true;
            minSpeedLimitPWM = Math.min(minSpeedLimitPWM, zone.speedLimitPWM);
          }
          if (zone.isQuietZone) {
            isHornBlocked = true;
          }
        }
      }
    }

    return {
      insideRestrictedZone: isInsideAnyRestricted,
      nearestZoneName: nearestZone ? nearestZone.name : 'None',
      distanceToZoneM: Number.isFinite(minDistance) ? Math.round(minDistance) : 0,
      isHornBlocked,
      speedLimitPWM: isInsideAnyRestricted ? minSpeedLimitPWM : 255,
    };
  }

  private pointInPolygon(lat: number, lon: number, points: Array<{ latitude: number; longitude: number }>): boolean {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const xi = points[i]!.longitude, yi = points[i]!.latitude;
      const xj = points[j]!.longitude, yj = points[j]!.latitude;

      const intersect = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private polygonCentroid(points: Array<{ latitude: number; longitude: number }>): { latitude: number; longitude: number } {
    let sumLat = 0;
    let sumLon = 0;
    for (const p of points) {
      sumLat += p.latitude;
      sumLon += p.longitude;
    }
    return {
      latitude: sumLat / (points.length || 1),
      longitude: sumLon / (points.length || 1),
    };
  }
}

export const geofenceEngine = new GeofenceEngineService();
