import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Expenses from "./expenses";
import * as expensesApi from "@/api/expenses.api";
import * as currencyApi from "@/api/currency.api";
import { ApiError } from "@/api/http";
import { useCountry } from "@/hooks/useCountry";
import { useExpenses } from "@/hooks/useExpenses";
import { useTripMembers } from "@/hooks/useTripMembers";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type { Expense } from "@/types/expense";

vi.mock("@/api/expenses.api");
vi.mock("@/api/currency.api");
vi.mock("@/hooks/useCountry");
vi.mock("@/hooks/useExpenses");
vi.mock("@/hooks/useTripMembers");
vi.mock("@/hooks/useCurrentUser");

const mockedCreate = vi.mocked(expensesApi.createExpense);
const mockedConvert = vi.mocked(currencyApi.convertToAud);

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 1,
    tripId: 1,
    title: "Ramen",
    totalAmount: 27.16,
    currency: "JPY",
    originalAmount: 3000,
    exchangeRate: 0.0090538,
    paidByUserId: 1,
    paidByUserName: "Kyle",
    createdByUserId: 1,
    createdByUserName: "Kyle",
    expenseDate: null,
    notes: null,
    createdAt: "2026-10-20T12:00:00",
    splits: [],
    ...overrides,
  };
}

function setUp(expenses: Expense[] = []) {
  vi.mocked(useExpenses).mockReturnValue({
    expenses,
    balances: [],
    loading: false,
    error: null,
    refetch: vi.fn(),
  });

  vi.mocked(useTripMembers).mockReturnValue({
    members: [
      {
        id: 1,
        tripId: 1,
        userId: 1,
        userName: "Kyle",
        userEmail: "kyle@test.com",
        role: "OWNER",
        joinedAt: "2026-10-01T00:00:00",
      },
    ],
    loading: false,
    error: null,
    refetch: vi.fn(),
  });

  vi.mocked(useCurrentUser).mockReturnValue({
    user: {
      id: 1,
      name: "Kyle",
      email: "kyle@test.com",
      createdAt: "2026-10-01T00:00:00",
      avatar: "",
      role: "USER",
    },
    loading: false,
    isAuthenticated: true,
  });

  vi.mocked(useCountry).mockReturnValue(null);
}

describe("Expenses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows what a foreign expense cost in its own currency", () => {
    setUp([makeExpense()]);

    render(<Expenses tripId="1" />);

    expect(screen.getByText("¥3,000 JPY →")).toBeInTheDocument();

    // once on the expense and once in the AUD total
    expect(screen.getAllByText("$27.16")).toHaveLength(2);

    expect(
      screen.getByText(/1 JPY = \$0\.00905 AUD/),
    ).toBeInTheDocument();
  });

  it("starts the form in the destination's currency", async () => {
    const user = userEvent.setup();
    setUp();
    vi.mocked(useCountry).mockReturnValue({ code: "JP", name: "Japan" });

    render(<Expenses tripId="1" tripDestination="Tokyo, Japan" />);

    await user.click(screen.getByRole("button", { name: /add expense/i }));

    expect(screen.getByLabelText("Currency")).toHaveValue("JPY");
  });

  it("falls back to AUD when the destination's currency isn't supported", async () => {
    const user = userEvent.setup();
    setUp();
    vi.mocked(useCountry).mockReturnValue({ code: "VN", name: "Vietnam" });

    render(<Expenses tripId="1" tripDestination="Hanoi, Vietnam" />);

    await user.click(screen.getByRole("button", { name: /add expense/i }));

    expect(screen.getByLabelText("Currency")).toHaveValue("AUD");
  });

  it("doesn't repeat the amount for AUD expenses", () => {
    setUp([
      makeExpense({
        currency: "AUD",
        originalAmount: 600,
        totalAmount: 600,
        exchangeRate: 1,
      }),
    ]);

    render(<Expenses tripId="1" />);

    expect(screen.getAllByText("$600.00")).toHaveLength(2);
    expect(screen.queryByText(/→/)).not.toBeInTheDocument();
  });

  it("previews the AUD amount and saves in the chosen currency", async () => {
    const user = userEvent.setup();
    setUp();

    mockedConvert.mockResolvedValue({
      currency: "JPY",
      amount: 3000,
      exchangeRate: 0.0090538,
      audAmount: 27.16,
    });
    mockedCreate.mockResolvedValue(makeExpense());

    render(<Expenses tripId="1" />);

    await user.click(screen.getByRole("button", { name: /add expense/i }));
    await user.type(screen.getByLabelText("Expense title *"), "Ramen");
    await user.type(screen.getByLabelText("Amount *"), "3000");
    await user.selectOptions(screen.getByLabelText("Currency"), "JPY");

    expect(await screen.findByText("≈ $27.16 AUD")).toBeInTheDocument();
    expect(mockedConvert).toHaveBeenLastCalledWith(3000, "JPY", undefined);

    await user.click(screen.getByRole("button", { name: "Save expense" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith(
        "1",
        expect.objectContaining({ totalAmount: 3000, currency: "JPY" }),
      ),
    );
  });

  it("explains when the exchange rate can't be fetched", async () => {
    const user = userEvent.setup();
    setUp();

    const message =
      "Couldn't get the JPY exchange rate right now. Try again, or enter the amount in AUD.";

    mockedConvert.mockRejectedValue(
      new ApiError(503, message, { currency: message }),
    );
    mockedCreate.mockRejectedValue(
      new ApiError(503, message, { currency: message }),
    );

    render(<Expenses tripId="1" />);

    await user.click(screen.getByRole("button", { name: /add expense/i }));
    await user.type(screen.getByLabelText("Expense title *"), "Ramen");
    await user.type(screen.getByLabelText("Amount *"), "3000");
    await user.selectOptions(screen.getByLabelText("Currency"), "JPY");
    await user.click(screen.getByRole("button", { name: "Save expense" }));

    expect(await screen.findAllByText(message)).not.toHaveLength(0);
  });
});
