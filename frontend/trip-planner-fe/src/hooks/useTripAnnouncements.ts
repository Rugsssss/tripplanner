import { useCallback, useEffect, useState } from "react";
import { getTripAnnouncements } from "@/api/tripAnnouncements.api";
import type { TripAnnouncement } from "@/types/tripAnnouncement";

export function useTripAnnouncements(tripId: string) {
  const [announcements, setAnnouncements] = useState<TripAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      try {
        const data = await getTripAnnouncements(tripId);
        if (!cancelled) {
          setAnnouncements(data);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load announcements");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, reloadKey]);

  return { announcements, loading, error, refetch };
}
