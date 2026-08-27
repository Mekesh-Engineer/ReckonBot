/**
 * Open Source Routing Machine (OSRM) Service
 * Provides free road navigation, turn-by-turn steps, distance (meters), and duration (seconds).
 */

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface RouteResult {
  distanceMeters: number;
  durationSeconds: number;
  geometry: [number, number][]; // [lat, lng] array ready for Leaflet Polyline
  steps: RouteStep[];
  summary: string;
}

/**
 * Fetch driving or walking route between two coordinates via Next.js server proxy or direct OSRM API.
 * @param start Start location { lat, lng }
 * @param end End location { lat, lng }
 * @param profile Routing profile: 'driving' | 'walking' | 'cycling'
 */
export async function fetchRoute(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  profile: 'driving' | 'walking' | 'cycling' = 'driving'
): Promise<RouteResult | null> {
  // Try server proxy first to leverage caching and avoid CORS / rate limits
  const startParam = `${start.lng.toFixed(6)},${start.lat.toFixed(6)}`;
  const endParam = `${end.lng.toFixed(6)},${end.lat.toFixed(6)}`;
  const proxyUrl = `/api/routing?start=${startParam}&end=${endParam}&profile=${profile}`;

  try {
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes.length > 0) {
        return parseOSRMResponse(data);
      }
    }
  } catch {
    // Fallback to direct client-side OSRM public API if proxy is unreachable
  }

  try {
    const directUrl = `https://router.project-osrm.org/route/v1/${profile}/${startParam};${endParam}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(directUrl);
    if (!res.ok) return null;
    const data = await res.json();
    return parseOSRMResponse(data);
  } catch (error) {
    console.error('OSRM Route fetch error:', error);
    return null;
  }
}

/**
 * Parse standard OSRM JSON response into a normalized RouteResult
 */
function parseOSRMResponse(data: any): RouteResult | null {
  if (!data.routes || data.routes.length === 0) return null;
  const primary = data.routes[0];

  // Convert GeoJSON [lng, lat] coordinates to Leaflet [lat, lng]
  const geometry: [number, number][] = primary.geometry.coordinates.map(
    (pt: [number, number]) => [pt[1], pt[0]]
  );

  const steps: RouteStep[] = [];
  if (primary.legs && primary.legs.length > 0) {
    for (const leg of primary.legs) {
      if (leg.steps) {
        for (const step of leg.steps) {
          const maneuverType = step.maneuver?.type || 'turn';
          const modifier = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
          const name = step.name ? ` onto ${step.name}` : '';
          steps.push({
            instruction: `${maneuverType.toUpperCase()}${modifier}${name}`,
            distanceMeters: Math.round(step.distance || 0),
            durationSeconds: Math.round(step.duration || 0),
          });
        }
      }
    }
  }

  return {
    distanceMeters: Math.round(primary.distance || 0),
    durationSeconds: Math.round(primary.duration || 0),
    geometry,
    steps,
    summary: `Distance: ${(primary.distance / 1000).toFixed(2)} km | ETA: ${Math.round(
      primary.duration / 60
    )} mins`,
  };
}
