export interface ExpenseSplit {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  amount: number;
}

export interface Expense {
  id: number;
  tripId: number;
  title: string;
  // always AUD; originalAmount is what was paid in `currency`
  totalAmount: number;
  currency: string;
  originalAmount: number;
  exchangeRate: number;

  paidByUserId: number;
  paidByUserName: string;

  createdByUserId: number;
  createdByUserName: string;

  expenseDate: string | null;
  notes: string | null;
  createdAt: string;

  splits: ExpenseSplit[];

  // The itinerary activity this expense was logged from, if any.
  tripItemId?: number | null;
}

export interface CreateExpenseRequest {
  title: string;
  // in `currency`; the backend converts it to AUD
  totalAmount: number;
  currency?: string;

  paidByUserId: number;
  participantUserIds: number[];

  expenseDate?: string;
  notes?: string;
  tripItemId?: number;
}

export type UpdateExpenseRequest = CreateExpenseRequest;

export interface TripBudget {
  budget: number | null;
  spent: number;
  upcoming: number;
  remaining: number | null;
}

export interface ExpenseBalance {
  userId: number;
  userName: string;
  userEmail: string;

  totalPaid: number;
  totalOwed: number;
  netBalance: number;
}

export interface CurrencyConversion {
  currency: string;
  amount: number;
  exchangeRate: number;
  audAmount: number;
}
