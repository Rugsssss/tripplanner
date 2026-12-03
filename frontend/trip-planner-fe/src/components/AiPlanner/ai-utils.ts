// Non-component helpers for the AI planner (kept apart for React fast refresh).

import { useEffect, useState } from "react";

import { searchPlaces } from "@/api/places.api";
import { findPlaceThumbnails } from "@/api/placePhoto.api";
import type { AiBudgetLevel, AiSuggestedItem } from "@/api/ai.api";

export const BUDGET_LEVELS: { value: AiBudgetLevel; label: string }[] = [
  { value: "BUDGET", label: "Budget" },
  { value: "MID", label: "Mid-range" },
  { value: "LUXURY", label: "Luxury" },
];

export type MapStatus = "checking" | "found" | "missing";

/**
 * Looks each suggestion up on OpenStreetMap (Photon), one at a time, as a
 * guard against the AI inventing places. Returns a status per suggestion,
 * keyed by title. Lookup failures count as "found" so an outage doesn't flag
 * everything.
 */
export function useMapCheck(items: AiSuggestedItem[], destination: string) {
  const [statuses, setStatuses] = useState<Record<string, MapStatus>>({});

  useEffect(() => {
    let live = true;

    (async () => {
      for (const item of items) {
        if (!live) return;
        let status: MapStatus;
        try {
          const results = await searchPlaces(item.title, destination, 1);
          status = results.length > 0 ? "found" : "missing";
        } catch {
          status = "found";
        }
        if (live) setStatuses((current) => ({ ...current, [item.title]: status }));
      }
    })();

    return () => {
      live = false;
    };
  }, [items, destination]);

  return (title: string): MapStatus => statuses[title] ?? "checking";
}

/**
 * Wikipedia article to take a suggestion's photo from. Restaurants without a
 * title from the AI are skipped: guessing from a name like "Moran" would pull
 * in the wrong article.
 */
export function photoTitle(item: AiSuggestedItem) {
  return item.wikipediaTitle ?? (item.itemType === "Food & Drink" ? null : item.title);
}

/**
 * Wikipedia thumbnails for a list of suggestions, fetched in one request.
 * The returned lookup gives a URL, null for "no photo", or undefined while
 * loading.
 */
export function usePlacePhotos(items: AiSuggestedItem[]) {
  const [loaded, setLoaded] = useState<{
    items: AiSuggestedItem[];
    urls: Record<string, string | null>;
  }>();

  useEffect(() => {
    const titles = items.map(photoTitle).filter((t): t is string => Boolean(t));
    if (titles.length === 0) return;
    let live = true;
    findPlaceThumbnails(titles).then((urls) => live && setLoaded({ items, urls }));
    return () => {
      live = false;
    };
  }, [items]);

  return (item: AiSuggestedItem): string | null | undefined => {
    const title = photoTitle(item)?.trim();
    if (!title) return null;
    if (loaded?.items !== items) return undefined;
    return loaded.urls[title] ?? null;
  };
}

export function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

/** Every date of the trip as YYYY-MM-DD, or [] if it has no dates. */
export function tripDates(start?: string, end?: string) {
  if (!start || !end) return [];
  const dates: string[] = [];
  const day = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (day <= last && dates.length < 366) {
    dates.push(toIsoDate(day));
    day.setDate(day.getDate() + 1);
  }
  return dates;
}

export function formatDay(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function toIsoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
