/**
 * Geofencing & Spatial Math Utilities
 * Fast client-side geometric calculations powered by Turf.js and Haversine formulas.
 */

import * as turf from '@turf/turf';

export interface GeofenceZone {
  id: string;
  name: string;
  shape:
    | { type: 'circle'; center: { lat: number; lng: number }; radiusM: number }
    | { type: 'polygon'; coordinates: Array<{ lat: number; lng: number }> };
  type: 'speed_clamp' | 'restricted_stop' | 'depot';
  speedLimitPWM: number;
  isQuietZone?: boolean;
  color: string;
  description: string;
}

export interface GeofenceEvaluation {
  zoneId: string;
  zoneName: string;
  isInside: boolean;
  distanceMeters: number;
  color: string;
  type: 'speed_clamp' | 'restricted_stop' | 'depot';
  speedLimitPWM: number;
}

export const ACTIVE_GEOFENCE_ZONES: GeofenceZone[] = [
  {
    id: 'zone-1',
    name: 'KEC EEE & EIE Department',
    shape: { type: 'circle', center: { lat: 11.27433137163663, lng: 77.60776507670889 }, radiusM: 70 },
    type: 'speed_clamp',
    speedLimitPWM: 100,
    isQuietZone: true,
    color: '#fbbf24', // Amber
    description: 'Academic quiet zone & 100 PWM speed clamp',
  },
  {
    id: 'zone-2',
    name: 'KEC IT Park & Kongu TBI Centre',
    shape: { type: 'circle', center: { lat: 11.27358246213858, lng: 77.60712068618346 }, radiusM: 60 },
    type: 'speed_clamp',
    speedLimitPWM: 120,
    isQuietZone: false,
    color: '#38bdf8', // Sky Blue
    description: 'Technology Business Incubator active perimeter (120 PWM)',
  },
  {
    id: 'zone-3',
    name: 'Kongu Bus Stand',
    shape: { type: 'circle', center: { lat: 11.273336035444302, lng: 77.60783613039241 }, radiusM: 50 },
    type: 'speed_clamp',
    speedLimitPWM: 80,
    isQuietZone: false,
    color: '#f97316', // Orange
    description: 'High-density transit zone (80 PWM speed clamp)',
  },
  {
    id: 'zone-4',
    name: 'KVITT Trust Building',
    shape: { type: 'circle', center: { lat: 11.273800223997624, lng: 77.60768977182664 }, radiusM: 45 },
    type: 'restricted_stop',
    speedLimitPWM: 0,
    isQuietZone: true,
    color: '#ef4444', // Red
    description: 'Administrative Trust Perimeter — Quiet Zone & Zero Speed',
  },
];

/**
 * Standard Haversine distance formula in meters between two lat/lng points.
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const from = turf.point([lon1, lat1]);
  const to = turf.point([lon2, lat2]);
  return turf.distance(from, to, { units: 'meters' });
}

/**
 * Check if a coordinate is inside a circle geofence.
 */
export function isInsideCircle(
  point: { lat: number; lng: number },
  center: { lat: number; lng: number },
  radiusMeters: number
): { isInside: boolean; distanceMeters: number } {
  const dist = calculateHaversineDistance(point.lat, point.lng, center.lat, center.lng);
  return {
    isInside: dist <= radiusMeters,
    distanceMeters: dist,
  };
}

/**
 * Check if a coordinate is inside a polygon geofence using Turf.js.
 */
export function isInsidePolygon(
  point: { lat: number; lng: number },
  polygonCoords: Array<{ lat: number; lng: number }>
): boolean {
  if (polygonCoords.length < 3) return false;
  const pt = turf.point([point.lng, point.lat]);
  const ring = polygonCoords.map((c) => [c.lng, c.lat]);
  // Ensure closed ring
  if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) {
    ring.push(ring[0]);
  }
  const poly = turf.polygon([ring]);
  return turf.booleanPointInPolygon(pt, poly);
}

/**
 * Evaluate all configured geofence zones against the robot's current position.
 */
export function evaluateAllZones(
  currentPos: { lat: number; lng: number },
  zones: GeofenceZone[]
): {
  evaluations: GeofenceEvaluation[];
  activeViolations: GeofenceEvaluation[];
  nearestZone: GeofenceEvaluation | null;
  isInsideAnyRestricted: boolean;
} {
  const evaluations: GeofenceEvaluation[] = zones.map((zone) => {
    if (zone.shape.type === 'circle') {
      const { isInside, distanceMeters } = isInsideCircle(
        currentPos,
        zone.shape.center,
        zone.shape.radiusM
      );
      return {
        zoneId: zone.id,
        zoneName: zone.name,
        isInside,
        distanceMeters,
        color: zone.color,
        type: zone.type,
        speedLimitPWM: zone.speedLimitPWM,
      };
    } else {
      const isInside = isInsidePolygon(currentPos, zone.shape.coordinates);
      // Calculate approximate center for distance
      const coords = zone.shape.coordinates;
      const centerLat = coords.reduce((acc, c) => acc + c.lat, 0) / coords.length;
      const centerLng = coords.reduce((acc, c) => acc + c.lng, 0) / coords.length;
      const dist = calculateHaversineDistance(currentPos.lat, currentPos.lng, centerLat, centerLng);
      return {
        zoneId: zone.id,
        zoneName: zone.name,
        isInside,
        distanceMeters: dist,
        color: zone.color,
        type: zone.type,
        speedLimitPWM: zone.speedLimitPWM,
      };
    }
  });

  const activeViolations = evaluations.filter((e) => e.isInside);
  const sorted = [...evaluations].sort((a, b) => a.distanceMeters - b.distanceMeters);
  const nearestZone = sorted.length > 0 ? sorted[0] : null;
  const isInsideAnyRestricted = activeViolations.some(
    (v) => v.type === 'restricted_stop' || v.type === 'speed_clamp'
  );

  return {
    evaluations,
    activeViolations,
    nearestZone,
    isInsideAnyRestricted,
  };
}
