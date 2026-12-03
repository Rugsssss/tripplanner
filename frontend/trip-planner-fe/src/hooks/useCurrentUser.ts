import { useEffect, useState } from "react";
import { getCurrentUser } from "@/api/auth.api";
import { ApiError } from "@/api/http";
import type { CurrentUser } from "@/types/user";


export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((data) => active && setUser(data))
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.isUnauthorized) {
          setUser(null);
        } else {
          console.error(error);
        }
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  return { user, loading, isAuthenticated: user !== null };
}
