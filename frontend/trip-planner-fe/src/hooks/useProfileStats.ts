import { useEffect, useState } from "react";
import { getProfileStats, type ProfileStats } from "@/api/profile.api";

export function useProfileStats() {
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    getProfileStats()
      .then((data) => { if (live) setStats(data); })
      .catch(() => { if (live) setError(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  return { stats, loading, error };
}
