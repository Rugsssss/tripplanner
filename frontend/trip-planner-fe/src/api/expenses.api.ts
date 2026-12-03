import { apiDelete, apiGet, apiPost, apiPut } from "@/api/http";

import type {
  CreateExpenseRequest,
  Expense,
  ExpenseBalance,
  TripBudget,
  UpdateExpenseRequest,
} from "@/types/expense";

export function createExpense(
  tripId: string,
  body: CreateExpenseRequest,
): Promise<Expense> {
  return apiPost<Expense>(`/api/expenses/trips/${tripId}`, body);
}

export function getTripExpenses(tripId: string): Promise<Expense[]> {
  return apiGet<Expense[]>(`/api/expenses/trips/${tripId}`);
}

export function getTripBalances(tripId: string): Promise<ExpenseBalance[]> {
  return apiGet<ExpenseBalance[]>(`/api/expenses/trips/${tripId}/balances`);
}

export function updateExpense(
  expenseId: number,
  body: UpdateExpenseRequest,
): Promise<Expense> {
  return apiPut<Expense>(`/api/expenses/${expenseId}`, body);
}

export function deleteExpense(expenseId: number): Promise<void> {
  return apiDelete<void>(`/api/expenses/${expenseId}`);
}

// Logs an activity's estimated cost, paid by me and split with everyone.
export function logTripItemExpense(
  tripId: string,
  itemId: number,
): Promise<Expense> {
  return apiPost<Expense>(`/api/expenses/trips/${tripId}/items/${itemId}`);
}

export function getTripBudget(tripId: string): Promise<TripBudget> {
  return apiGet<TripBudget>(`/api/trips/${tripId}/budget`);
}

export function updateTripBudget(
  tripId: string,
  budget: number | null,
): Promise<TripBudget> {
  return apiPut<TripBudget>(`/api/trips/${tripId}/budget`, { budget });
}
