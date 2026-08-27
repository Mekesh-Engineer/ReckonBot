/**
 * Geocoding & Address Search Service
 * Uses Photon (by Komoot, powered by OpenStreetMap data) and OSM Nominatim.
 * Free, fast, and requires no API key.
 */

export interface GeocodeResult {
  displayName: string;
  name: string;
  city?: string;
  country?: string;
  lat: number;
  lng: number;
}

/**
 * Search locations by query string with autocomplete support.
 */
export async function searchAddress(query: string, limit = 5): Promise<GeocodeResult[]> {
  if (!query || query.trim().length < 2) return [];

  // 1. Try Photon (fast, typo-tolerant autocomplete)
  try {
    const encoded = encodeURIComponent(query.trim());
    const res = await fetch(`https://photon.komoot.io/api/?q=${encoded}&limit=${limit}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        return data.features.map((f: any) => {
          const props = f.properties || {};
          const parts = [props.name, props.street, props.city || props.district, props.country].filter(
            Boolean
          );
          return {
            displayName: parts.join(', '),
            name: props.name || props.street || 'Location',
            city: props.city || props.district || props.state,
            country: props.country,
            lat: f.geometry.coordinates[1],
            lng: f.geometry.coordinates[0],
          };
        });
      }
    }
  } catch {
    // Fallback to Nominatim
  }

  // 2. Fallback to OpenStreetMap Nominatim
  try {
    const encoded = encodeURIComponent(query.trim());
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encoded}&limit=${limit}&addressdetails=1`,
      {
        headers: { 'User-Agent': 'ReckonBot-MissionControl/1.0' },
        signal: AbortSignal.timeout(3000),
      }
    );
    if (res.ok) {
      const data = await res.json();
      return data.map((item: any) => ({
        displayName: item.display_name,
        name: item.name || item.display_name.split(',')[0],
        city: item.address?.city || item.address?.town || item.address?.county,
        country: item.address?.country,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      }));
    }
  } catch (error) {
    console.error('Geocoding search failed:', error);
  }

  return [];
}

/**
 * Reverse geocode a latitude/longitude coordinate to a human-readable location name.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      {
        headers: { 'User-Agent': 'ReckonBot-MissionControl/1.0' },
        signal: AbortSignal.timeout(3000),
      }
    );
    if (res.ok) {
      const data = await res.json();
      return data.display_name || null;
    }
  } catch {
    // Reverse geocode failed
  }
  return null;
}
