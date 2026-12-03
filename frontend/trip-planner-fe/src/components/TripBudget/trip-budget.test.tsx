import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TripBudget from "./trip-budget";
import * as expensesApi from "@/api/expenses.api";

vi.mock("@/api/expenses.api");

const mockedGetBudget = vi.mocked(expensesApi.getTripBudget);
const mockedUpdateBudget = vi.mocked(expensesApi.updateTripBudget);

describe("TripBudget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows what is spent, planned and left", async () => {
    mockedGetBudget.mockResolvedValue({
      budget: 1000,
      spent: 520,
      upcoming: 30,
      remaining: 450,
    });

    render(<TripBudget tripId="7" isOwner={false} />);

    expect(await screen.findByText("$1000.00")).toBeInTheDocument();
    expect(screen.getByText("$520.00")).toBeInTheDocument();
    expect(screen.getByText("$30.00")).toBeInTheDocument();
    expect(screen.getByText("$450.00")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit budget" })).not.toBeInTheDocument();
  });

  it("flags an overspent trip", async () => {
    mockedGetBudget.mockResolvedValue({
      budget: 100,
      spent: 150,
      upcoming: 0,
      remaining: -50,
    });

    render(<TripBudget tripId="7" isOwner={false} />);

    expect(await screen.findByText("Over budget")).toBeInTheDocument();
    expect(screen.getByText("$50.00")).toBeInTheDocument();
  });

  it("lets the owner set a budget", async () => {
    const user = userEvent.setup();
    mockedGetBudget.mockResolvedValue({
      budget: null,
      spent: 0,
      upcoming: 0,
      remaining: null,
    });
    mockedUpdateBudget.mockResolvedValue({
      budget: 800,
      spent: 0,
      upcoming: 0,
      remaining: 800,
    });

    render(<TripBudget tripId="7" isOwner />);

    await user.click(await screen.findByRole("button", { name: "Set budget" }));
    fireEvent.change(screen.getByLabelText("Budget amount"), {
      target: { value: "800" },
    });
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mockedUpdateBudget).toHaveBeenCalledWith("7", 800);
    expect(await screen.findAllByText("$800.00")).toHaveLength(2);
  });
});
