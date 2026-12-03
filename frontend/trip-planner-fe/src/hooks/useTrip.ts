import { useCallback, useEffect, useState } from "react";
import { getTrip } from "@/api/trips.api";
import type { Trip } from "@/types/trip";

export function useTrip(id: string) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      const data = await getTrip(id);
      setTrip(data);
      setError(null);
      return data;
    } catch {
      setError("Failed to load trip");
      return null;
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function loadTrip() {
      setLoading(true);
      try {
        const data = await getTrip(id);
        if (!cancelled) {
          setTrip(data);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load trip");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTrip();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return {
    trip,
    setTrip,
    loading,
    error,
    refetch,
  };
}
