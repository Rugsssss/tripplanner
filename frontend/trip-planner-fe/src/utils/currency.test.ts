import { describe, it, expect } from "vitest";

import {
  BASE_CURRENCY,
  CURRENCIES,
  currencyForCountry,
  currencyName,
  formatMoney,
  formatRate,
} from "./currency";

describe("currency utils", () => {
  it("lists AUD first", () => {
    expect(CURRENCIES[0]).toBe(BASE_CURRENCY);
  });

  it("formats AUD amounts in dollars", () => {
    expect(formatMoney(27.16)).toBe("$27.16");
  });

  it("formats yen without cents", () => {
    expect(formatMoney(3000, "JPY")).toBe("¥3,000");
  });

  it("names currencies from their code", () => {
    expect(currencyName("JPY")).toBe("Japanese Yen");
  });

  it("finds a country's currency when it can be converted", () => {
    expect(currencyForCountry("JP")).toBe("JPY");
    expect(currencyForCountry("FR")).toBe("EUR");
    expect(currencyForCountry("VN")).toBeUndefined();
    expect(currencyForCountry(null)).toBeUndefined();
  });

  it("only maps countries to currencies in the dropdown", () => {
    const codes = ["JP", "US", "GB", "DE", "TH", "NZ", "SG", "KR", "IN"];

    for (const code of codes) {
      expect(CURRENCIES).toContain(currencyForCountry(code));
    }
  });

  it("formats exchange rates to 3 significant figures", () => {
    expect(formatRate(0.0090538)).toBe("$0.00905");
    expect(formatRate(1.4219)).toBe("$1.42");
  });
});
