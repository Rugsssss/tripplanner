import { useCallback, useEffect, useState } from "react";
import { getTrips } from "@/api/trips.api";
import type { Trip } from "@/types/trip";

export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadTrips() {
      setLoading(true);

      try {
        const data = await getTrips();

        if (!cancelled) {
          setTrips(data);
          setError(null);
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError("Failed to load trips.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTrips();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return {
    trips,
    loading,
    error,
    refetch,
  };
}
