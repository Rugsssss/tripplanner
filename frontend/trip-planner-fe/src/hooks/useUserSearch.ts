import { useEffect, useState } from "react";
import { searchUsers } from "@/api/users.api";
import type { UserSummary } from "@/types/user";


export function useUserSearch(term: string, debounceMs = 300) {
  const [results, setResults] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const handle = setTimeout(() => {
      setLoading(true);
      searchUsers(term)
        .then((data) => {
          if (!active) return;
          setResults(data);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          console.error(err);
          setError("Couldn't load people right now.");
        })
        .finally(() => active && setLoading(false));
    }, debounceMs);

    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [term, debounceMs]);

  return { results, loading, error };
}
