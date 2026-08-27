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
    id: 'zone-01',
    name: 'KEC Academic Quiet Zone (EEE/EIE)',
    shape: { type: 'circle', center: { lat: 11.274361, lng: 77.607455 }, radiusM: 70 },
    type: 'speed_clamp',
    speedLimitPWM: 100,
    isQuietZone: true,
    color: '#fbbf24', // Amber
    description: 'Acoustic horn muted & PWM clamped to 100 max in academic block',
  },
  {
    id: 'zone-02',
    name: 'KEC High-Voltage Lab Safety Perimeter',
    shape: { type: 'circle', center: { lat: 11.273600, lng: 77.606800 }, radiusM: 60 },
    type: 'restricted_stop',
    speedLimitPWM: 0,
    isQuietZone: false,
    color: '#ef4444', // Red
    description: 'Hazardous testing zone — Auto E-Stop cutoff enforced',
  },
  {
    id: 'zone-03',
    name: 'KEC North Robotics Depot Yard',
    shape: { type: 'circle', center: { lat: 11.275200, lng: 77.608200 }, radiusM: 50 },
    type: 'depot',
    speedLimitPWM: 150,
    isQuietZone: false,
    color: '#a855f7', // Purple
    description: 'Designated docking & battery charging perimeter',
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
