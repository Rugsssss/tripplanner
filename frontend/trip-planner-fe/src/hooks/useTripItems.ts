import { useCallback, useEffect, useState } from "react";
import { getTripItems } from "@/api/tripItems.api";
import type { TripItem } from "@/types/tripItem";

// Loads a trip's activities. Mirrors the useTrip.ts pattern (async loader
// defined inside the effect) and exposes `refetch` via a reload key so the
// add-activity form (work item 2) can refresh the list after a create.
export function useTripItems(tripId: string) {
  const [items, setItems] = useState<TripItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getTripItems(tripId);
        if (!cancelled) {
          setItems(data);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Failed to load activities");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, reloadKey]);

  return { items, loading, error, refetch };
}
