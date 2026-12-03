import { describe, expect, it } from "vitest";

import { judgeDestination } from "./places.api";

const tokyo = { properties: { name: "Tokyo", country: "Japan", type: "city" } };
const japan = { properties: { name: "Japan", country: "Japan", type: "country" } };
const tokmok = { properties: { name: "Tokmok", country: "Kyrgyzstan", type: "city" } };

describe("judgeDestination", () => {
  it("accepts a place whose name matches, ignoring case and accents", () => {
    expect(judgeDestination("tokyo", [tokyo]).valid).toBe(true);
    expect(
      judgeDestination("Reykjavík", [
        { properties: { name: "Reykjavik", country: "Iceland" } },
      ]).valid,
    ).toBe(true);
  });

  it("checks the country part when one is given", () => {
    expect(judgeDestination("Tokyo, Japan", [tokyo]).valid).toBe(true);
    expect(judgeDestination("Tokyo, Frnace", [tokyo]).valid).toBe(false);
  });

  it("rejects fuzzy matches and offers them as suggestions", () => {
    expect(judgeDestination("Tokioo", [tokyo, tokmok, japan])).toEqual({
      valid: false,
      suggestions: ["Tokyo, Japan", "Tokmok, Kyrgyzstan", "Japan"],
    });
  });

  it("rejects places with no results at all", () => {
    expect(judgeDestination("Qwzxv", [])).toEqual({ valid: false, suggestions: [] });
  });
});
