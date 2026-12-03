import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TripTabs from "./trip-tabs";

describe("TripTabs", () => {
  it("names every tab, so icon-only tabs on phones are still announced", () => {
    render(<TripTabs active="Overview" onChange={vi.fn()} showAi />);

    for (const name of ["Overview", "Itinerary", "Map", "Expenses", "AI Planner"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Overview" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Map" })).toHaveAttribute("aria-pressed", "false");
  });

  it("hides the AI Planner unless allowed and reports clicks", async () => {
    const onChange = vi.fn();
    render(<TripTabs active="Overview" onChange={onChange} />);

    expect(screen.queryByRole("button", { name: "AI Planner" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Map" }));
    expect(onChange).toHaveBeenCalledWith("Map");
  });
});
