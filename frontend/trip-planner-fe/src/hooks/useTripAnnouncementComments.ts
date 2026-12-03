import { useCallback, useEffect, useState } from "react";
import { getTripAnnouncementComments } from "@/api/tripAnnouncements.api";
import type { TripAnnouncementComment } from "@/types/tripAnnouncement";

export function useTripAnnouncementComments(
  tripId: string,
  announcementId: number,
) {
  const [comments, setComments] = useState<TripAnnouncementComment[]>([]);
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
        const data = await getTripAnnouncementComments(tripId, announcementId);
        if (!cancelled) {
          setComments(data);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load comments");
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
  }, [announcementId, reloadKey, tripId]);

  return { comments, loading, error, refetch };
}
