import { useCallback, useEffect, useState } from "react";

import { getTripBalances, getTripExpenses } from "@/api/expenses.api";

import type { Expense, ExpenseBalance } from "@/types/expense";

export function useExpenses(tripId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [balances, setBalances] = useState<ExpenseBalance[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      try {
        const [expenseData, balanceData] = await Promise.all([
          getTripExpenses(tripId),
          getTripBalances(tripId),
        ]);

        if (cancelled) {
          return;
        }

        setExpenses(expenseData);

        setBalances(balanceData);

        setError(null);
      } catch {
        if (!cancelled) {
          setError("Failed to load expenses");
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

  return {
    expenses,
    balances,
    loading,
    error,
    refetch,
  };
}
