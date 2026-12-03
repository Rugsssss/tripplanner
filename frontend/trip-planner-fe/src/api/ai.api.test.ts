import { describe, expect, it } from "vitest";

import { toTripItemRequest, type AiSuggestedItem } from "./ai.api";

const ramen: AiSuggestedItem = {
  title: "Ichiran Shibuya",
  itemType: "Food & Drink",
  location: "Shibuya, Tokyo",
  itemDate: "2099-03-01",
  itemTime: "19:30:00",
  durationMinutes: 60,
  estimatedCost: 25,
  notes: "Famous solo-booth ramen.",
  wikipediaTitle: null,
};

describe("toTripItemRequest", () => {
  it("turns the per-person price into a group cost and keeps the price in the notes", () => {
    expect(toTripItemRequest(ramen, { groupSize: 4 })).toEqual({
      title: "Ichiran Shibuya",
      itemType: "Food & Drink",
      location: "Shibuya, Tokyo",
      itemDate: "2099-03-01",
      itemTime: "19:30",
      durationMinutes: 60,
      estimatedCost: 100,
      notes: "Famous solo-booth ramen. About $25.00 per person. (Suggested by AI)",
    });
  });

  it("schedules undated recommendations on the chosen day", () => {
    const request = toTripItemRequest(
      { ...ramen, itemDate: null, itemTime: null, notes: null, estimatedCost: 0 },
      { date: "2099-03-02", groupSize: 1 },
    );

    expect(request.itemDate).toBe("2099-03-02");
    expect(request.itemTime).toBeUndefined();
    expect(request.estimatedCost).toBe(0);
    expect(request.notes).toBe("(Suggested by AI)");
  });

  it("keeps notes within the backend's 1000-character limit", () => {
    const request = toTripItemRequest({ ...ramen, notes: "x".repeat(1000) }, { groupSize: 3 });
    expect(request.notes!.length).toBeLessThanOrEqual(1000);
    expect(request.notes).toMatch(/About \$25\.00 per person\. \(Suggested by AI\)$/);
  });

  it("refuses to add a recommendation without a day", () => {
    expect(() => toTripItemRequest({ ...ramen, itemDate: null }, { groupSize: 1 })).toThrow();
  });
});
