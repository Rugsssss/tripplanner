import { useCallback, useEffect, useState } from "react";
import { getFriendActivity } from "@/api/friends.api";
import { ApiError } from "@/api/http";
import type { FriendActivity } from "@/types/friend";

export function useFriendActivity() {
  const [activity, setActivity] = useState<FriendActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setLoading(true);
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    getFriendActivity()
      .then((data) => {
        if (!active) return;
        setActivity(data);
        setRequiresAuth(false);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.isUnauthorized) {
          setRequiresAuth(true);
          setActivity([]);
        } else {
          console.error(error);
        }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return { activity, loading, requiresAuth, refetch };
}
