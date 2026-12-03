import { useCallback, useEffect, useState } from "react";
import { getTripMembers } from "@/api/trips.api";
import type { TripMember } from "@/types/trip";

const NO_MEMBERS: TripMember[] = [];

export function useTripMembers(tripId: string, enabled = true) {
  const [members, setMembers] = useState<TripMember[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const data = await getTripMembers(tripId);
        if (!cancelled) {
          setMembers(data);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Failed to load trip members");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, enabled, reloadKey]);

  // While disabled, report an empty list instead of whatever was loaded before.
  if (!enabled) {
    return { members: NO_MEMBERS, loading: false, error: null, refetch };
  }

  return { members, loading, error, refetch };
}
