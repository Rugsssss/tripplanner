import { useEffect, useState } from "react";

import { convertToAud } from "@/api/currency.api";
import { ApiError } from "@/api/http";
import { BASE_CURRENCY } from "@/utils/currency";

import type { CurrencyConversion } from "@/types/expense";

interface PreviewResult {
  key: string;
  preview: CurrencyConversion | null;
  error: string | null;
}

// Live "≈ $27.16 AUD" preview while a foreign-currency expense is typed in.
export function useAudPreview(
  amount: string,
  currency: string,
  date: string,
  debounceMs = 400,
) {
  const [result, setResult] = useState<PreviewResult | null>(null);

  const value = Number(amount);
  const skip = currency === BASE_CURRENCY || !(value > 0);

  // results are tagged with the inputs they were for, so a slow
  // response never shows against amounts typed after it
  const key = `${value}|${currency}|${date}`;

  useEffect(() => {
    if (skip) return;

    let active = true;

    const handle = window.setTimeout(async () => {
      try {
        const data = await convertToAud(value, currency, date || undefined);
        if (!active) return;
        setResult({ key, preview: data, error: null });
      } catch (err) {
        if (!active) return;
        setResult({
          key,
          preview: null,
          error:
            err instanceof ApiError
              ? err.message
              : "Couldn't convert to AUD right now.",
        });
      }
    }, debounceMs);

    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [skip, key, value, currency, date, debounceMs]);

  if (skip) {
    return { preview: null, error: null, converting: false };
  }

  const current = result?.key === key ? result : null;

  return {
    preview: current?.preview ?? null,
    error: current?.error ?? null,
    converting: current === null,
  };
}
