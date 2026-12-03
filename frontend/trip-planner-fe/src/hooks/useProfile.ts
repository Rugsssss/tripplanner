import { useEffect, useState } from "react";
import { getCurrentUser } from "@/api/auth.api";
import type { CurrentUser } from "@/types/user";

export function useProfile() {
  const [user, setUser] =
    useState<CurrentUser | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data =
          await getCurrentUser();

        console.log(data);

        setUser(data);
      } catch (error) {
        console.error(error);

        setError(
          "Failed to load profile."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  return {
    user,
    loading,
    error,
    setUser,
  };
}