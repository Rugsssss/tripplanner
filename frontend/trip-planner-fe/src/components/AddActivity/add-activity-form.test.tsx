import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddActivityForm from "./add-activity-form";
import * as api from "@/api/tripItems.api";
import * as expensesApi from "@/api/expenses.api";
import * as tripsApi from "@/api/trips.api";
import * as authApi from "@/api/auth.api";
import { ApiError } from "@/api/http";
import type { TripItem } from "@/types/tripItem";
import type { Expense } from "@/types/expense";
import type { TripMember } from "@/types/trip";

vi.mock("@/api/tripItems.api");
vi.mock("@/api/expenses.api");
vi.mock("@/api/trips.api");
vi.mock("@/api/auth.api");

const mockedCreate = vi.mocked(api.createTripItem);
const mockedCreateExpense = vi.mocked(expensesApi.createExpense);

const members = [
  { userId: 1, userName: "Alice" },
  { userId: 2, userName: "Bob" },
] as TripMember[];

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText("Activity title *"), {
    target: { value: "teamLab Planets" },
  });
  fireEvent.change(screen.getByLabelText("Category *"), {
    target: { value: "Attraction" },
  });
  fireEvent.change(screen.getByLabelText("Date *"), {
    target: { value: "12/09/2026" },
  });
}

describe("AddActivityForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tripsApi.getTripMembers).mockResolvedValue(members);
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({
      id: 2,
      name: "Bob",
      email: "bob@example.com",
      createdAt: "",
      role: "USER",
    });
  });

  it("blocks submit and shows errors when required fields are empty", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();

    render(
      <AddActivityForm tripId="1" onSuccess={onSuccess} onCancel={() => {}} />
    );

    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(screen.getByText("Date is required")).toBeInTheDocument();
    // Category always has a value (it defaults to Attraction), so it can't be missing.
    expect(screen.getByLabelText("Category *")).toHaveValue("Attraction");
    expect(mockedCreate).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("submits a valid activity and calls onSuccess", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);

    render(
      <AddActivityForm tripId="7" onSuccess={onSuccess} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith(
        "7",
        expect.objectContaining({
          title: "teamLab Planets",
          itemType: "Attraction",
          itemDate: "2026-09-12",
        })
      )
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("sends the booking link with the activity", async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);

    render(
      <AddActivityForm tripId="7" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    fireEvent.change(screen.getByLabelText("Booking link"), {
      target: { value: "https://www.klook.com/activity/123" },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith(
        "7",
        expect.objectContaining({
          bookingUrl: "https://www.klook.com/activity/123",
        })
      )
    );
  });

  it("blocks a booking link that is not a web address", async () => {
    const user = userEvent.setup();

    render(
      <AddActivityForm tripId="7" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    fireEvent.change(screen.getByLabelText("Booking link"), {
      target: { value: "javascript:alert(1)" },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText("Enter a link starting with http:// or https://")
    ).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it("limits the calendar to the trip days", () => {
    const { container } = render(
      <AddActivityForm
        tripId="1"
        tripStartDate="2026-09-10"
        tripEndDate="2026-09-15"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    const picker = container.querySelector('input[type="date"]');
    expect(picker).toHaveAttribute("min", "2026-09-10");
    expect(picker).toHaveAttribute("max", "2026-09-15");
  });

  it.each([
    ["before the trip", "09/09/2026"],
    ["after the trip", "16/09/2026"],
  ])("won't submit a date %s", async (_, outsideDate) => {
    const user = userEvent.setup();

    render(
      <AddActivityForm
        tripId="1"
        tripStartDate="2026-09-10"
        tripEndDate="2026-09-15"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    fillRequiredFields();
    fireEvent.change(screen.getByLabelText("Date *"), {
      target: { value: outsideDate },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    // the date field marks itself invalid, so the browser blocks the submit
    expect(screen.getByLabelText("Date *")).toBeInvalid();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it("submits a date on the last day of the trip", async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);

    render(
      <AddActivityForm
        tripId="1"
        tripStartDate="2026-09-10"
        tripEndDate="2026-09-15"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    fillRequiredFields();
    fireEvent.change(screen.getByLabelText("Date *"), {
      target: { value: "15/09/2026" },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith(
        "1",
        expect.objectContaining({ itemDate: "2026-09-15" })
      )
    );
  });

  it("shows a field error when the API rejects with 400", async () => {
    const user = userEvent.setup();
    mockedCreate.mockRejectedValue(
      new ApiError(400, "Bad Request", { title: "title must be at most 255 characters" })
    );

    render(
      <AddActivityForm tripId="1" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText("title must be at most 255 characters")
    ).toBeInTheDocument();
  });

  it("shows field errors for optional fields when the API rejects with 400", async () => {
    const user = userEvent.setup();
    mockedCreate.mockRejectedValue(
      new ApiError(400, "Bad Request", {
        notes: "notes must be at most 1000 characters",
        estimatedCost: "estimatedCost cannot be negative",
      })
    );

    render(
      <AddActivityForm tripId="1" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText("notes must be at most 1000 characters")
    ).toBeInTheDocument();
    expect(
      screen.getByText("estimatedCost cannot be negative")
    ).toBeInTheDocument();
  });

  it("shows a general error when a 400 names no form field", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    // Spring's default body, e.g. for a date the server can't parse
    mockedCreate.mockRejectedValue(
      new ApiError(400, "Bad Request", {
        timestamp: "2026-10-26T01:06:24.592Z",
        status: 400,
        error: "Bad Request",
        path: "/api/trips/1/items",
      })
    );

    render(
      <AddActivityForm tripId="1" onSuccess={onSuccess} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText("Could not add the activity. Please try again.")
    ).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("does not create an expense unless the box is ticked", async () => {
    const user = userEvent.setup();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);

    render(
      <AddActivityForm tripId="7" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() => expect(mockedCreate).toHaveBeenCalled());
    expect(mockedCreateExpense).not.toHaveBeenCalled();
  });

  it("requires an amount when logging an expense", async () => {
    const user = userEvent.setup();

    render(
      <AddActivityForm tripId="7" onSuccess={() => {}} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByLabelText("Also split this as a shared expense"));
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText("Amount must be greater than 0")
    ).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it("creates the activity then an expense paid by me, split with everyone", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);
    mockedCreateExpense.mockResolvedValue({ id: 9 } as Expense);

    render(
      <AddActivityForm tripId="7" onSuccess={onSuccess} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByLabelText("Also split this as a shared expense"));
    await screen.findByRole("button", { name: "Bob" });
    fireEvent.change(screen.getByLabelText("Expense amount *"), {
      target: { value: "120" },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() =>
      expect(mockedCreateExpense).toHaveBeenCalledWith("7", {
        title: "teamLab Planets",
        totalAmount: 120,
        paidByUserId: 2,
        participantUserIds: [1, 2],
        expenseDate: "2026-09-12",
        tripItemId: 5,
      })
    );
    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("keeps the form open when the expense fails and does not re-add the activity on retry", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mockedCreate.mockResolvedValue({ id: 5 } as TripItem);
    mockedCreateExpense
      .mockRejectedValueOnce(
        new ApiError(400, "Bad Request", {
          expense: "expenseDate cannot be after the trip end date",
        })
      )
      .mockResolvedValueOnce({ id: 9 } as Expense);

    render(
      <AddActivityForm tripId="7" onSuccess={onSuccess} onCancel={() => {}} />
    );

    fillRequiredFields();
    await user.click(screen.getByLabelText("Also split this as a shared expense"));
    await screen.findByRole("button", { name: "Bob" });
    fireEvent.change(screen.getByLabelText("Expense amount *"), {
      target: { value: "50" },
    });
    await user.click(screen.getByRole("button", { name: "Add activity" }));

    expect(
      await screen.findByText(/expenseDate cannot be after the trip end date/)
    ).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Add activity" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(mockedCreateExpense).toHaveBeenCalledTimes(2);
  });
});
