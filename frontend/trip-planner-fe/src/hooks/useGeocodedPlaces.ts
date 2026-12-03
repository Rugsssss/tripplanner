import { useEffect, useState } from "react";
import {
  geocode,
  getCachedCoordinates,
  type Coordinates,
} from "@/api/geocoding.api";

// A place to put on the map. `queries` are tried in order until one resolves,
// e.g. ["Senso-ji, Tokyo", "Senso-ji"] so a trip's destination can
// disambiguate short activity locations.
export interface PlaceQuery {
  key: string;
  queries: string[];
}

// Nominatim allows about one request per second; cached lookups skip the wait.
export const GEOCODE_REQUEST_GAP_MS = 1100;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Geocodes places one at a time, publishing each result as it arrives so pins
// appear progressively. Keys that can't be found map to null.
export function useGeocodedPlaces(places: PlaceQuery[]) {
  const [results, setResults] = useState<Record<string, Coordinates | null>>(
    {}
  );
  const [loading, setLoading] = useState(places.length > 0);

  // Callers build `places` inline, so key the effect on its contents.
  const signature = JSON.stringify(places);

  useEffect(() => {
    const pending: PlaceQuery[] = JSON.parse(signature);
    let cancelled = false;

    async function load() {
      setLoading(pending.length > 0);
      let lastRequestAt = 0;

      for (const place of pending) {
        let found: Coordinates | null = null;

        for (const query of place.queries) {
          if (getCachedCoordinates(query) === undefined) {
            const sinceLast = Date.now() - lastRequestAt;
            if (sinceLast < GEOCODE_REQUEST_GAP_MS) {
              await wait(GEOCODE_REQUEST_GAP_MS - sinceLast);
            }
            lastRequestAt = Date.now();
          }
          if (cancelled) return;

          try {
            found = await geocode(query);
          } catch {
            found = null; // Network/service error: leave this place unpinned.
          }
          if (found) break;
        }

        if (cancelled) return;
        setResults((current) => ({ ...current, [place.key]: found }));
      }

      if (!cancelled) setLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [signature]);

  return { results, loading };
}
