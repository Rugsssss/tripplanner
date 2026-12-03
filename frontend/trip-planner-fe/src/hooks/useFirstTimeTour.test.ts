import { beforeEach, describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";

import { useFirstTimeTour } from "./useFirstTimeTour";

const KEY = "tour-itinerary-complete-42";

describe("useFirstTimeTour", () => {
  beforeEach(() => localStorage.clear());

  it("waits for the user, then runs the first time and records it", () => {
    const { result, rerender } = renderHook(
      ({ known }) => useFirstTimeTour(KEY, known),
      { initialProps: { known: false } },
    );
    expect(result.current).toBe(false);

    rerender({ known: true });
    expect(result.current).toBe(true);
    expect(localStorage.getItem(KEY)).toBe("true");
  });

  it("keeps running for the rest of that visit even though it's now recorded", () => {
    const { result, rerender } = renderHook(() => useFirstTimeTour(KEY, true));
    rerender();
    rerender();
    expect(result.current).toBe(true);
  });

  it("never runs again on a later visit, even if the tour was closed early", () => {
    renderHook(() => useFirstTimeTour(KEY, true)).unmount();

    const { result } = renderHook(() => useFirstTimeTour(KEY, true));
    expect(result.current).toBe(false);
  });

  it("is tracked per user", () => {
    renderHook(() => useFirstTimeTour(KEY, true)).unmount();

    const { result } = renderHook(() => useFirstTimeTour("tour-itinerary-complete-7", true));
    expect(result.current).toBe(true);
  });
});
