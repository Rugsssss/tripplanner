import { useMemo, useState } from "react";
import { Check, Landmark, Loader2, Plus, Search, UtensilsCrossed } from "lucide-react";

import {
  getRecommendations,
  toTripItemRequest,
  type AiCategory,
  type AiRecommendations,
} from "@/api/ai.api";
import { createTripItem } from "@/api/tripItems.api";
import type { TripItem } from "@/types/tripItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNote, PhotoCredit, SectionCard, Segmented, SuggestionDetails } from "./ai-shared";
import { formatDay, useMapCheck, usePlacePhotos } from "./ai-utils";

const CATEGORIES: { value: AiCategory; label: string }[] = [
  { value: "FOOD", label: "Food & drink" },
  { value: "SIGHTS", label: "Famous sights" },
];

export default function PlacePicks({
  tripId,
  destination,
  dates,
  groupSize,
  onItemsAdded,
  className,
}: {
  tripId: string;
  destination: string;
  /** Trip members; AI prices are per person, activity costs are per group. */
  groupSize: number;
  /** Trip dates as YYYY-MM-DD; empty if the trip has none. */
  dates: string[];
  /** Called with the activities that were created, so the trip page can highlight them. */
  onItemsAdded: (items: TripItem[]) => void;
  className?: string;
}) {
  const [category, setCategory] = useState<AiCategory>("FOOD");
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AiRecommendations | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const places = useMemo(() => result?.places ?? [], [result]);
  const mapStatus = useMapCheck(places, destination);
  const photoFor = usePlacePhotos(places);

  async function handleSearch() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await getRecommendations(tripId, { category, query: query.trim() || undefined }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The AI planner couldn't respond.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SectionCard
      icon={category === "FOOD" ? <UtensilsCrossed className="size-5" /> : <Landmark className="size-5" />}
      title="Food & sights"
      className={className}
      description="Well-known restaurants and must-see spots, with rough prices. Add any to a day of your trip."
    >
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Looking for" options={CATEGORIES} value={category} onChange={setCategory} />

        <div className="min-w-[220px] flex-1">
          <label htmlFor="ai-place-query" className="mb-2 block text-sm font-semibold text-brand-deep">
            Anything specific? <span className="font-normal text-brand-ink/70">(optional)</span>
          </label>
          <Input
            id="ai-place-query"
            value={query}
            maxLength={300}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && !loading && handleSearch()}
            placeholder={category === "FOOD" ? "Vegetarian, ramen, cheap eats" : "Kid-friendly, museums, views"}
            className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
          />
        </div>

        <Button
          onClick={handleSearch}
          disabled={loading}
          className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          {loading ? "Finding places…" : "Find places"}
        </Button>
      </div>

      {error && <ErrorNote message={error} />}

      {result && (
        <div className="mt-6 animate-in fade-in duration-300">
          {places.length === 0 ? (
            <p className="text-sm text-brand-ink">No suggestions came back. Try a different search.</p>
          ) : (
            <ul className="stagger grid gap-3 lg:grid-cols-2">
              {places.map((place, index) => (
                <li
                  key={`${index}-${place.title}`}
                  className="flex flex-col gap-4 rounded-2xl border border-brand-teal/10 p-4"
                >
                  <SuggestionDetails
                    item={place}
                    currency={result.currency}
                    status={mapStatus(place.title)}
                    photo={photoFor(place)}
                  />
                  <AddToDay
                    dates={dates}
                    onAdd={async (date) => {
                      const created = await createTripItem(
                        tripId,
                        toTripItemRequest(place, { date, groupSize }),
                      );
                      onItemsAdded([created]);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          {places.length > 0 && <PhotoCredit />}
        </div>
      )}
    </SectionCard>
  );
}

function AddToDay({
  dates,
  onAdd,
}: {
  dates: string[];
  onAdd: (date: string) => Promise<void>;
}) {
  const [date, setDate] = useState(dates[0] ?? "");
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    setState("adding");
    setError(null);
    try {
      await onAdd(date);
      setState("added");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add it.");
      setState("idle");
    }
  }

  if (state === "added") {
    return (
      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-teal">
        <Check className="size-4" />
        Added for {formatDay(date)}
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {dates.length > 0 ? (
          <select
            aria-label="Day to add it to"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-9 rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-sm text-brand-deep"
          >
            {dates.map((option) => (
              <option key={option} value={option}>
                {formatDay(option)}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="date"
            aria-label="Day to add it to"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-9 rounded-xl border border-brand-teal/20 bg-brand-white px-3 text-sm text-brand-deep"
          />
        )}
        <Button
          size="sm"
          onClick={handleAdd}
          disabled={!date || state === "adding"}
          className="h-9 rounded-full bg-brand-teal px-4 text-brand-white hover:bg-brand-deep"
        >
          {state === "adding" ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          Add to trip
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-brand-danger">{error}</p>}
    </div>
  );
}
