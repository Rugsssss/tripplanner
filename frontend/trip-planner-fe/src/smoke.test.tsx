import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

// Smoke test: proves the Vitest + React Testing Library + jsdom harness works,
// including jest-dom matchers (toBeInTheDocument) from vitest.setup.ts.
describe("test harness", () => {
  it("renders a React element and finds it in the DOM", () => {
    render(<h1>TripPlanner</h1>);
    expect(
      screen.getByRole("heading", { name: "TripPlanner" })
    ).toBeInTheDocument();
  });
});
