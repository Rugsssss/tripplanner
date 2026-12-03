import { useCallback, useEffect, useState } from "react";
import { getTripExpenses } from "@/api/expenses.api";

// Ids of the activities that already have an expense logged against them.
// Expenses are members-only, so pass enabled=false for public viewers.
export function useLoggedActivities(tripId: string, enabled: boolean) {
  const [loggedItemIds, setLoggedItemIds] = useState<Set<number>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function load() {
      try {
        const expenses = await getTripExpenses(tripId);
        if (!cancelled) {
          setLoggedItemIds(
            new Set(
              expenses.flatMap((expense) =>
                expense.tripItemId != null ? [expense.tripItemId] : []
              )
            )
          );
        }
      } catch {
        // Without the list every activity just offers "Log expense";
        // the server still refuses a second log of the same activity.
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, enabled, reloadKey]);

  return { loggedItemIds, refetch };
}
