/**
 * Geofence Domain Types
 *
 * Defines geofence zone shapes, boundaries, speed limits,
 * and quiet zone configurations.
 */

/** Circular geofence zone */
export interface CircleZone {
  type: 'circle';
  center: {
    latitude: number;
    longitude: number;
  };
  radiusM: number;
}

/** Polygon geofence zone (3+ vertices) */
export interface PolygonZone {
  type: 'polygon';
  vertices: Array<{
    latitude: number;
    longitude: number;
  }>;
}

/** Union of all supported zone shapes */
export type ZoneShape = CircleZone | PolygonZone;

/** Complete geofence zone definition */
export interface GeoZone {
  id: string;
  name: string;
  shape: ZoneShape;
  speedLimitPWM: number;     // Max PWM when inside zone (0–255)
  isQuietZone: boolean;       // Horn blocked inside this zone
  isRestricted: boolean;      // Vehicle speed throttled
  color: string;              // Hex color for map rendering
  createdAt: string;          // ISO 8601
  updatedAt: string;          // ISO 8601
}

/** Zone evaluation result */
export interface ZoneEvaluation {
  isInsideZone: boolean;
  zoneName: string;
  distanceToEdgeM: number;
  appliedSpeedLimitPWM: number;
  hornBlocked: boolean;
}
