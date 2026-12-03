import { useEffect, useState } from "react";
import { getTripBudget } from "@/api/expenses.api";
import type { TripBudget } from "@/types/expense";

// refreshKey lets a parent reload the numbers after expenses change elsewhere.
export function useTripBudget(tripId: string, refreshKey = 0) {
  const [budget, setBudget] = useState<TripBudget | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getTripBudget(tripId);
        if (!cancelled) {
          setBudget(data);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Failed to load the budget");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, refreshKey]);

  return { budget, setBudget, loading, error };
}
