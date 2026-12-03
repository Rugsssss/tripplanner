import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AvailabilityCalendar from "./availability-calendar";
import * as api from "@/api/availability.api";
import * as tripItemsApi from "@/api/tripItems.api";
import * as authApi from "@/api/auth.api";
import { ApiError } from "@/api/http";
import type { Availability, AvailabilityOverlap } from "@/types/availability";

vi.mock("@/api/availability.api");
vi.mock("@/api/tripItems.api");
vi.mock("@/api/auth.api");

const mockedGetAvailability = vi.mocked(api.getTripAvailability);
const mockedGetOverlaps = vi.mocked(api.getTripOverlaps);
const mockedCreate = vi.mocked(api.createAvailability);

// The calendar opens on the trip's start date. 12 September 2026 is a
// Saturday, so the default week view shows 7–13 September.
const TRIP_START = "2026-09-12";

function sampleSlot(overrides: Partial<Availability> = {}): Availability {
  return {
    id: 1,
    tripId: 1,
    userId: 1,
    userName: "Kyle",
    userEmail: "kyle@example.com",
    date: "2026-09-12",
    startTime: "09:00",
    endTime: "12:00",
    createdAt: "2026-06-11T12:00:00",
    ...overrides,
  };
}

function sampleOverlap(
  overrides: Partial<AvailabilityOverlap> = {}
): AvailabilityOverlap {
  return {
    date: "2026-09-12",
    startTime: "09:00",
    endTime: "10:00",
    availableUserIds: [1, 2],
    availableCount: 2,
    totalMembers: 4,
    ...overrides,
  };
}

describe("AvailabilityCalendar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tripItemsApi.getTripItems).mockResolvedValue([]);
    vi.mocked(authApi.getCurrentUser).mockResolvedValue({
      id: 3,
      name: "Reed",
      email: "reed@example.com",
      createdAt: "",
      role: "USER",
    });
  });

  it("prompts sign-in when the request is unauthorized", async () => {
    mockedGetAvailability.mockRejectedValue(
      new ApiError(401, "Unauthorized", null)
    );
    mockedGetOverlaps.mockRejectedValue(new ApiError(401, "Unauthorized", null));

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);

    expect(
      await screen.findByText("Sign in to view and share trip availability.")
    ).toBeInTheDocument();
  });

  it("shows the empty state when no availability is shared", async () => {
    mockedGetAvailability.mockResolvedValue([]);
    mockedGetOverlaps.mockResolvedValue([]);

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);

    expect(
      await screen.findByText("You haven't shared any free time yet.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Add more availability to discover overlapping free time.")
    ).toBeInTheDocument();
  });

  it("renders member slots and overlap summary when authorized", async () => {
    mockedGetAvailability.mockResolvedValue([sampleSlot()]);
    mockedGetOverlaps.mockResolvedValue([sampleOverlap()]);

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);

    // Opens in week view on the week containing the trip's start date.
    expect(await screen.findByText("Kyle")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "7–13 September 2026" })
    ).toBeInTheDocument();
    expect(screen.getByText("2/4 free")).toBeInTheDocument();
  });

  it("shows only that day's slots in day view", async () => {
    const user = userEvent.setup();
    mockedGetAvailability.mockResolvedValue([
      sampleSlot(),
      sampleSlot({ id: 2, userId: 2, userName: "Mia", date: "2026-09-14" }),
    ]);
    mockedGetOverlaps.mockResolvedValue([]);

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);
    await screen.findByText("Kyle");

    await user.click(screen.getByRole("button", { name: "day" }));
    expect(
      screen.getByRole("heading", { name: "Saturday 12 September 2026" })
    ).toBeInTheDocument();
    expect(screen.getByText("Kyle")).toBeInTheDocument();
    expect(screen.queryByText("Mia")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("heading", { name: "Monday 14 September 2026" })
    ).toBeInTheDocument();
    expect(screen.getByText("Mia")).toBeInTheDocument();
    expect(screen.queryByText("Kyle")).not.toBeInTheDocument();
  });

  it("moves between months with the navigation buttons", async () => {
    const user = userEvent.setup();
    mockedGetAvailability.mockResolvedValue([sampleSlot()]);
    mockedGetOverlaps.mockResolvedValue([]);

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);
    await screen.findByText("Kyle");

    await user.click(screen.getByRole("button", { name: "month" }));
    expect(
      screen.getByRole("heading", { name: "September 2026" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("heading", { name: "October 2026" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous" }));
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(
      screen.getByRole("heading", { name: "August 2026" })
    ).toBeInTheDocument();
  });

  it("lets a member add availability and reloads the calendar", async () => {
    const user = userEvent.setup();
    const reedSlot = sampleSlot({ userId: 3, userName: "Reed" });
    mockedGetAvailability
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([reedSlot]);
    mockedGetOverlaps.mockResolvedValue([]);
    mockedCreate.mockResolvedValue(reedSlot);

    render(<AvailabilityCalendar tripId="1" tripStartDate={TRIP_START} />);
    expect(
      await screen.findByText("You haven't shared any free time yet.")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add availability" }));
    // The open form has its own "Add availability" submit button.
    const form = screen
      .getByRole("heading", { name: "When are you free?" })
      .closest("form")!;
    fireEvent.change(within(form).getByLabelText("Date *"), {
      target: { value: "12/09/2026" },
    });
    fireEvent.change(within(form).getByLabelText("From *"), {
      target: { value: "09:00" },
    });
    fireEvent.change(within(form).getByLabelText("To *"), {
      target: { value: "12:00" },
    });
    await user.click(within(form).getByRole("button", { name: "Add availability" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith("1", {
        date: "2026-09-12",
        startTime: "09:00",
        endTime: "12:00",
      })
    );
    expect(await screen.findByText("Reed")).toBeInTheDocument();
    expect(
      screen.queryByText("You haven't shared any free time yet.")
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Date *")).not.toBeInTheDocument();
  });
});
