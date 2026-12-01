/**
 * Canonical Location & Telemetry Configuration for ReckonBot V2X
 * Single Source of Truth for Default Coordinates, Location Hierarchies, and GPS Validation.
 */

/**
 * Canonical Default Location:
 * Kongu Engineering College – EEE & EIE Department
 * Kumaran Nagar, Vadamugam Vellode, Tamil Nadu 638060
 * Plus Code: 7JF5+M3V
 */
export interface DefaultLocationDef {
  lat: number;
  lng: number;
  latitude: number;
  longitude: number;
  altitude: number;
  name: string;
  address: string;
  plusCode: string;
}

export const DEFAULT_LOCATION: DefaultLocationDef = {
  lat: 11.27433137163663,
  lng: 77.60776507670889,
  latitude: 11.27433137163663,
  longitude: 77.60776507670889,
  altitude: 260.0,
  name: 'KEC EEE & EIE Department',
  address: 'Kongu Engineering College, Perundurai, Erode, Tamil Nadu 638060',
  plusCode: '7JF5+M3V',
};

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
  hasFix?: boolean;
  hdop?: number;
  satellites?: number;
  source: 'bot' | 'device' | 'default';
}

export interface RouteProgress {
  totalDistanceM: number;
  remainingDistanceM: number;
  completedDistanceM: number;
  progressPercent: number;
  etaMinutes: number;
  distanceFromRouteM: number;
  isOffRoute: boolean;
  lastUpdated: number;
}

/**
 * Validates latitude and longitude ranges, filtering out (0,0) NMEA unacquired null islands.
 */
export function validateCoordinates(lat?: number | null, lng?: number | null): boolean {
  if (lat === undefined || lat === null || lng === undefined || lng === null) return false;
  if (isNaN(lat) || isNaN(lng)) return false;
  if (lat === 0 && lng === 0) return false; // Null island rejection
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Checks whether GPS telemetry timestamp is recent (within maxAgeMs).
 */
export function isGpsFresh(timestampMs?: number, maxAgeMs = 5000): boolean {
  if (!timestampMs || timestampMs <= 0) return false;
  return Date.now() - timestampMs < maxAgeMs;
}

/**
 * Formats a coordinate into clean Decimal Degrees (DD) or Degrees Minutes Seconds (DMS)
 */
export function formatCoordinates(lat: number, lng: number, format: 'DD' | 'DMS' = 'DD'): string {
  if (format === 'DD') {
    return `${lat.toFixed(6)}°, ${lng.toFixed(6)}°`;
  }
  const toDmsStr = (deg: number, isLat: boolean) => {
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const minFull = (abs - d) * 60;
    const m = Math.floor(minFull);
    const s = ((minFull - m) * 60).toFixed(1);
    const dir = isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W';
    return `${d}° ${m}' ${s}" ${dir}`;
  };
  return `${toDmsStr(lat, true)}, ${toDmsStr(lng, false)}`;
}
