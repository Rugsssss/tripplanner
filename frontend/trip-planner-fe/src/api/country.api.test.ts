import { describe, expect, it } from "vitest";

import { funFacts, matchCountryName } from "./country.api";

const byName = new Map([
  ["japan", "JP"],
  ["france", "FR"],
  ["usa", "US"],
]);

describe("matchCountryName", () => {
  it("matches the country part of a destination, last part first", () => {
    expect(matchCountryName("Kyoto, Japan", byName)).toBe("JP");
    expect(matchCountryName("Paris, Texas, USA", byName)).toBe("US");
    expect(matchCountryName(" France ", byName)).toBe("FR");
  });

  it("returns null when no part names a country", () => {
    expect(matchCountryName("Kyoto", byName)).toBeNull();
  });
});

describe("funFacts", () => {
  it("formats the most interesting facts first and skips missing ones", () => {
    expect(
      funFacts({
        code: "JP",
        name: "Japan",
        highest: "Mount Fuji",
        highestM: 3777,
        drives: "left",
        population: 123_802_000,
      }),
    ).toEqual([
      "Highest point: Mount Fuji (3,777 m)",
      "Cars drive on the left",
      "Home to 123.8M people",
    ]);
  });
});
