import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddAvailabilityForm from "./add-availability-form";
import * as api from "@/api/availability.api";
import { ApiError } from "@/api/http";
import type { Availability } from "@/types/availability";

vi.mock("@/api/availability.api");

const mockedCreate = vi.mocked(api.createAvailability);

function fillFields(start = "09:00", end = "12:00", date = "12/09/2026") {
  fireEvent.change(screen.getByLabelText("Date *"), {
    target: { value: date },
  });
  fireEvent.change(screen.getByLabelText("From *"), {
    target: { value: start },
  });
  fireEvent.change(screen.getByLabelText("To *"), {
    target: { value: end },
  });
}

describe("AddAvailabilityForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks submit and shows errors when fields are empty", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();

    render(
      <AddAvailabilityForm
        tripId="1"
        onSuccess={onSuccess}
        onCancel={() => {}}
      />
    );

    await user.click(screen.getByRole("button", { name: "Add availability" }));

    expect(await screen.findByText("Date is required")).toBeInTheDocument();
    expect(screen.getByText("Start time is required")).toBeInTheDocument();
    expect(screen.getByText("End time is required")).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("rejects an end time that is not after the start time", async () => {
    const user = userEvent.setup();

    render(
      <AddAvailabilityForm
        tripId="1"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    fillFields("12:00", "09:00");
    await user.click(screen.getByRole("button", { name: "Add availability" }));

    expect(
      await screen.findByText("End time must be after start time")
    ).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it("submits a valid slot and calls onSuccess", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mockedCreate.mockResolvedValue({ id: 5 } as Availability);

    render(
      <AddAvailabilityForm
        tripId="7"
        onSuccess={onSuccess}
        onCancel={() => {}}
      />
    );

    fillFields();
    await user.click(screen.getByRole("button", { name: "Add availability" }));

    await waitFor(() =>
      expect(mockedCreate).toHaveBeenCalledWith("7", {
        date: "2026-09-12",
        startTime: "09:00",
        endTime: "12:00",
      })
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("blocks a date outside the trip", async () => {
    const user = userEvent.setup();

    render(
      <AddAvailabilityForm
        tripId="1"
        tripStartDate="2026-09-10"
        tripEndDate="2026-09-15"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    fillFields("09:00", "12:00", "16/09/2026");
    await user.click(screen.getByRole("button", { name: "Add availability" }));

    // the date field marks itself invalid, so the browser blocks the submit
    expect(screen.getByLabelText("Date *")).toBeInvalid();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it("shows the backend's availability error when the API rejects with 400", async () => {
    const user = userEvent.setup();
    mockedCreate.mockRejectedValue(
      new ApiError(400, "Bad Request", {
        availability: "date must be within the trip dates",
      })
    );

    render(
      <AddAvailabilityForm
        tripId="1"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    fillFields();
    await user.click(screen.getByRole("button", { name: "Add availability" }));

    expect(
      await screen.findByText("date must be within the trip dates")
    ).toBeInTheDocument();
  });
});
