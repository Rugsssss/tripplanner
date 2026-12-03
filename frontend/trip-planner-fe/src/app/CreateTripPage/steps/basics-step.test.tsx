import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BasicsStep from "./basics-step";
import { emptyBasics, type TripBasics } from "../types";

// Holds the basics like the Create Trip page does, so typed dates flow back in.
function StatefulBasicsStep() {
  const [basics, setBasics] = useState<TripBasics>({
    ...emptyBasics,
    destination: "Tokyo",
    name: "Japan 2026",
  });
  return (
    <>
      <BasicsStep
        value={basics}
        onChange={(patch) => setBasics((current) => ({ ...current, ...patch }))}
        onBack={vi.fn()}
        onNext={vi.fn()}
      />
      <output aria-label="dates">
        {basics.startDate}|{basics.endDate}
      </output>
    </>
  );
}

describe("BasicsStep trip dates", () => {
  it("takes the dates as DD/MM/YYYY and keeps them as ISO", async () => {
    const user = userEvent.setup();
    render(<StatefulBasicsStep />);

    await user.type(screen.getByLabelText("Start date"), "01122026");
    await user.type(screen.getByLabelText("End date"), "07122026");

    expect(screen.getByLabelText("Start date")).toHaveValue("01/12/2026");
    expect(screen.getByLabelText("End date")).toHaveValue("07/12/2026");
    expect(screen.getByLabelText("dates")).toHaveTextContent("2026-12-01|2026-12-07");
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("stops the year at four digits", async () => {
    const user = userEvent.setup();
    render(<StatefulBasicsStep />);

    await user.type(screen.getByLabelText("Start date"), "2510266666");

    expect(screen.getByLabelText("Start date")).toHaveValue("25/10/2666");
  });

  it("keeps Continue disabled until both dates are complete", async () => {
    const user = userEvent.setup();
    render(<StatefulBasicsStep />);

    await user.type(screen.getByLabelText("Start date"), "01122026");
    await user.type(screen.getByLabelText("End date"), "0712");

    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("flags an end date before the start date", async () => {
    const user = userEvent.setup();
    render(<StatefulBasicsStep />);

    await user.type(screen.getByLabelText("Start date"), "07122026");
    await user.type(screen.getByLabelText("End date"), "01122026");

    expect(screen.getByText("End date can't be before the start date.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });
});
