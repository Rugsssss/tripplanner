import { useCallback, useEffect, useState } from "react";
import { getPublicTrips } from "@/api/trips.api";
import type { Trip } from "@/types/trip";

export function usePublicTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);

      try {
        const data = await getPublicTrips();

        if (active) {
          setTrips(data);
          setError(null);
        }
      } catch (err) {
        console.error(err);
        if (active) setError("Couldn't load public trips.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return { trips, loading, error, refetch };
}
