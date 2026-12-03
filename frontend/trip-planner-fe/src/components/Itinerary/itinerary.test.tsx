import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Itinerary from "./itinerary";
import * as api from "@/api/tripItems.api";
import * as expensesApi from "@/api/expenses.api";
import type { TripItem } from "@/types/tripItem";
import type { Expense } from "@/types/expense";

vi.mock("@/api/tripItems.api");
vi.mock("@/api/expenses.api");

const mockedGetTripItems = vi.mocked(api.getTripItems);
const mockedGetTripExpenses = vi.mocked(expensesApi.getTripExpenses);
const mockedLogExpense = vi.mocked(expensesApi.logTripItemExpense);

function makeItem(overrides: Partial<TripItem> = {}): TripItem {
  return {
    id: 1,
    tripId: 1,
    title: "teamLab Planets",
    itemType: "Attraction",
    location: "Toyosu",
    itemDate: "2026-09-12",
    itemTime: "14:00",
    notes: null,
    estimatedCost: 42,
    createdAt: "2026-06-11T12:00:00",
    ...overrides,
  };
}

describe("Itinerary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetTripExpenses.mockResolvedValue([]);
  });

  it("logs an activity's cost as an expense in one click", async () => {
    const user = userEvent.setup();
    mockedGetTripItems.mockResolvedValue([makeItem({ id: 4, estimatedCost: 42 })]);
    mockedLogExpense.mockResolvedValue({ id: 9, tripItemId: 4 } as Expense);

    render(<Itinerary tripId="7" />);

    await user.click(await screen.findByRole("button", { name: "Log expense" }));

    expect(mockedLogExpense).toHaveBeenCalledWith("7", 4);
  });

  it("highlights activities that were just added", async () => {
    mockedGetTripItems.mockResolvedValue([
      makeItem({ id: 4, title: "Kinkaku-ji" }),
      makeItem({ id: 5, title: "Nishiki Market" }),
    ]);

    render(<Itinerary tripId="7" highlightIds={new Set([5])} />);

    const added = (await screen.findByText("Nishiki Market")).closest("article");
    const existing = screen.getByText("Kinkaku-ji").closest("article");
    expect(added).toHaveClass("just-added");
    expect(existing).not.toHaveClass("just-added");
  });

  it("marks activities that are already logged", async () => {
    mockedGetTripItems.mockResolvedValue([makeItem({ id: 4, estimatedCost: 42 })]);
    mockedGetTripExpenses.mockResolvedValue([{ id: 9, tripItemId: 4 } as Expense]);

    render(<Itinerary tripId="7" />);

    expect(await screen.findByText("Expense logged")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Log expense" })).not.toBeInTheDocument();
  });

  it("does not offer logging once the trip has ended", async () => {
    mockedGetTripItems.mockResolvedValue([makeItem({ id: 4, estimatedCost: 42 })]);

    render(<Itinerary tripId="7" ended />);

    expect(await screen.findByText("teamLab Planets")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Log expense" })).not.toBeInTheDocument();
  });

  it("does not offer logging to public viewers", async () => {
    mockedGetTripItems.mockResolvedValue([makeItem({ id: 4, estimatedCost: 42 })]);

    render(<Itinerary tripId="7" readOnly />);

    expect(await screen.findByText("teamLab Planets")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Log expense" })).not.toBeInTheDocument();
    expect(mockedGetTripExpenses).not.toHaveBeenCalled();
  });

  it("renders activities grouped by day", async () => {
    mockedGetTripItems.mockResolvedValue([
      makeItem({ id: 1, title: "teamLab Planets", itemDate: "2026-09-12" }),
      makeItem({
        id: 2,
        title: "Senso-ji",
        itemDate: "2026-09-13",
        itemType: "Sightseeing",
      }),
    ]);

    render(<Itinerary tripId="1" />);

    expect(await screen.findByText("teamLab Planets")).toBeInTheDocument();
    expect(screen.getByText("Senso-ji")).toBeInTheDocument();
    expect(screen.getByText("Attraction")).toBeInTheDocument();
    expect(screen.getByText("Sightseeing")).toBeInTheDocument();
  });

  it("shows the empty state when there are no activities", async () => {
    mockedGetTripItems.mockResolvedValue([]);

    render(<Itinerary tripId="1" />);

    expect(await screen.findByText("No activities yet")).toBeInTheDocument();
  });

  it("shows an error state when the request fails", async () => {
    mockedGetTripItems.mockRejectedValue(new Error("boom"));

    render(<Itinerary tripId="1" />);

    expect(
      await screen.findByText("Failed to load activities")
    ).toBeInTheDocument();
  });
});
