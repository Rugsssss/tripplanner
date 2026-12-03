import { apiGet } from "./http";

import type { CurrencyConversion } from "@/types/expense";

export function convertToAud(
  amount: number,
  currency: string,
  date?: string,
): Promise<CurrencyConversion> {
  return apiGet<CurrencyConversion>("/api/currencies/convert", {
    query: { amount, currency, date },
  });
}
