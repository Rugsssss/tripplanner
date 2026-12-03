import { useCallback, useEffect, useState } from "react";
import {
  getTripAvailability,
  getTripOverlaps,
} from "@/api/availability.api";
import { ApiError } from "@/api/http";
import type { Availability, AvailabilityOverlap } from "@/types/availability";

// Loads a trip's shared availability plus the computed overlaps. Distinguishes
// "not signed in" (401) from a genuine error so the calendar can prompt login.
export function useAvailability(tripId: string) {
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [overlaps, setOverlaps] = useState<AvailabilityOverlap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [slots, laps] = await Promise.all([
          getTripAvailability(tripId),
          getTripOverlaps(tripId),
        ]);
        if (!cancelled) {
          setAvailability(slots);
          setOverlaps(laps);
          setError(null);
          setUnauthenticated(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.isUnauthorized) {
          setUnauthenticated(true);
        } else {
          setError("Failed to load availability");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, reloadKey]);

  return { availability, overlaps, loading, error, unauthenticated, refetch };
}
