// Turns free-text place names (trip destination, activity locations) into
// map coordinates using OpenStreetMap's Nominatim service. It is free and needs
// no API key, but its usage policy allows roughly one request per second and
// asks clients to cache results, so lookups are cached in localStorage and
// callers (see useGeocodedPlaces) space their requests out.

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const CACHE_KEY = "tripplanner.geocode.v1";

export interface Coordinates {
  lat: number;
  lng: number;
}

// null is cached too, so places Nominatim can't find aren't re-requested.
type GeocodeCache = Record<string, Coordinates | null>;

function normalise(query: string): string {
  return query.trim().toLowerCase();
}

function readCache(): GeocodeCache {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") as GeocodeCache;
  } catch {
    return {};
  }
}

function writeCache(cache: GeocodeCache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or blocked - caching is best effort.
  }
}

// undefined = never looked up; null = looked up but not found.
export function getCachedCoordinates(
  query: string
): Coordinates | null | undefined {
  return readCache()[normalise(query)];
}

export async function geocode(query: string): Promise<Coordinates | null> {
  const key = normalise(query);
  const cached = readCache()[key];
  if (cached !== undefined) return cached;

  const params = new URLSearchParams({ q: query, format: "json", limit: "1" });
  const response = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Geocoding failed with status ${response.status}`);
  }

  const results = (await response.json()) as { lat: string; lon: string }[];
  const coords =
    results.length > 0
      ? { lat: Number(results[0].lat), lng: Number(results[0].lon) }
      : null;

  writeCache({ ...readCache(), [key]: coords });
  return coords;
}
