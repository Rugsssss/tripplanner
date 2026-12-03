import { useMemo, useState } from "react";
import { CalendarRange, Loader2, Sparkles } from "lucide-react";

import {
  draftItinerary,
  toTripItemRequest,
  type AiBudgetLevel,
  type AiItinerary,
  type AiPace,
} from "@/api/ai.api";
import { createTripItem } from "@/api/tripItems.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TripItem } from "@/types/tripItem";
import { ErrorNote, PhotoCredit, SectionCard, Segmented, SuggestionDetails } from "./ai-shared";
import { BUDGET_LEVELS, formatDay, useMapCheck, usePlacePhotos } from "./ai-utils";

// Matches AiPlannerService.MAX_ITINERARY_DAYS on the backend.
const MAX_AI_DAYS = 10;

const PACES: { value: AiPace; label: string }[] = [
  { value: "RELAXED", label: "Relaxed" },
  { value: "BALANCED", label: "Balanced" },
  { value: "PACKED", label: "Packed" },
];


export default function ItineraryDrafter({
  tripId,
  destination,
  dayCount,
  groupSize,
  onItemsAdded,
}: {
  tripId: string;
  destination: string;
  /** Days in the trip; 0 if it has no dates. */
  dayCount: number;
  /** Trip members; AI prices are per person, activity costs are per group. */
  groupSize: number;
  /** Called with the activities that were created, so the trip page can highlight them. */
  onItemsAdded: (items: TripItem[]) => void;
}) {
  const [interests, setInterests] = useState("");
  const [pace, setPace] = useState<AiPace>("BALANCED");
  const [budgetLevel, setBudgetLevel] = useState<AiBudgetLevel>("MID");

  const [plan, setPlan] = useState<AiItinerary | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Explicit ticks/unticks; anything not here uses the default below.
  const [picked, setPicked] = useState<Record<number, boolean>>({});

  const items = useMemo(() => plan?.items ?? [], [plan]);
  const mapStatus = useMapCheck(items, destination);
  const photoFor = usePlacePhotos(items);

  const isPicked = (index: number) =>
    picked[index] ?? mapStatus(items[index].title) !== "missing";
  const pickedCount = items.filter((_, index) => isPicked(index)).length;

  const days = useMemo(() => {
    const byDate = new Map<string, number[]>();
    items.forEach((item, index) => {
      const date = item.itemDate ?? "";
      byDate.set(date, [...(byDate.get(date) ?? []), index]);
    });
    return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [items]);

  async function handleDraft() {
    setLoading(true);
    setError(null);
    setPlan(null);
    setPicked({});
    try {
      setPlan(
        await draftItinerary(tripId, {
          interests: interests.trim() || undefined,
          pace,
          budgetLevel,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "The AI planner couldn't respond.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd() {
    setAdding(true);
    setError(null);
    const addedIndexes = new Set<number>();
    const added = () => addedIndexes.size;
    const created: TripItem[] = [];
    try {
      for (const [index, item] of items.entries()) {
        if (!isPicked(index)) continue;
        created.push(await createTripItem(tripId, toTripItemRequest(item, { groupSize })));
        addedIndexes.add(index);
      }
      setPlan(null);
    } catch (err) {
      // Drop what made it in, so trying again can't add duplicates.
      setPlan((current) =>
        current && {
          ...current,
          items: current.items.filter((_, index) => !addedIndexes.has(index)),
        },
      );
      setPicked({});
      setError(
        `${added()} added, then one failed: ${err instanceof Error ? err.message : "unknown error"}`,
      );
    } finally {
      if (created.length > 0) onItemsAdded(created);
      setAdding(false);
    }
  }

  return (
    <SectionCard
      icon={<CalendarRange className="size-5" />}
      title="Draft an itinerary"
      description="Tell the AI what you're into and it suggests a day-by-day plan. You choose what to keep."
    >
      {dayCount === 0 ? (
        <p className="rounded-2xl bg-brand-mint/30 px-4 py-3 text-sm text-brand-ink">
          Add dates to this trip first so the planner knows which days to fill.
        </p>
      ) : (
        <div className="space-y-5">
          <div>
            <label htmlFor="ai-interests" className="mb-2 block text-sm font-semibold text-brand-deep">
              What are you into?
            </label>
            <Input
              id="ai-interests"
              value={interests}
              maxLength={500}
              onChange={(event) => setInterests(event.target.value)}
              placeholder="Temples, street food, a day trip out of the city"
              className="h-11 rounded-xl border-brand-teal/20 bg-brand-white text-brand-deep"
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <Segmented label="Pace" options={PACES} value={pace} onChange={setPace} />
            <Segmented
              label="Budget"
              options={BUDGET_LEVELS}
              value={budgetLevel}
              onChange={setBudgetLevel}
            />
          </div>

          <Button
            onClick={handleDraft}
            disabled={loading || adding}
            className="h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Planning your days…" : plan ? "Draft again" : "Draft itinerary"}
          </Button>
          {loading && (
            <p className="text-sm text-brand-ink/75">This can take up to a minute for longer trips.</p>
          )}
          {dayCount > MAX_AI_DAYS && (
            <p className="text-sm text-brand-ink/75">
              Your trip is {dayCount} days long; the planner drafts the first {MAX_AI_DAYS} days.
            </p>
          )}
        </div>
      )}

      {error && <ErrorNote message={error} />}

      {plan && (
        <div className="mt-7 border-t border-brand-teal/10 pt-6 animate-in fade-in duration-300">
          {plan.summary && <p className="text-sm leading-6 text-brand-ink">{plan.summary}</p>}

          {items.length === 0 ? (
            <p className="mt-4 text-sm text-brand-ink">
              The planner didn't come back with any usable suggestions. Try again or change your
              interests.
            </p>
          ) : (
            <>
              <div className="mt-5 space-y-6">
                {days.map(([date, indexes]) => (
                  <div key={date}>
                    <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-brand-teal">
                      {formatDay(date)}
                    </h3>
                    <ul className="stagger space-y-2">
                      {indexes.map((index) => (
                        <li key={index}>
                          <label className="flex cursor-pointer gap-3 rounded-2xl border border-brand-teal/10 p-4 transition-colors hover:bg-brand-mint/15 has-[:checked]:border-brand-teal/30 has-[:checked]:bg-brand-mint/20">
                            <input
                              type="checkbox"
                              checked={isPicked(index)}
                              onChange={(event) =>
                                setPicked((current) => ({ ...current, [index]: event.target.checked }))
                              }
                              className="mt-1 size-4 shrink-0 accent-brand-teal"
                            />
                            <SuggestionDetails
                              item={items[index]}
                              currency={plan.currency}
                              status={mapStatus(items[index].title)}
                              photo={photoFor(items[index])}
                            />
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <PhotoCredit />

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  onClick={handleAdd}
                  disabled={adding || pickedCount === 0}
                  className="h-11 rounded-full bg-brand-teal px-6 font-semibold text-brand-white hover:bg-brand-deep"
                >
                  {adding && <Loader2 className="size-4 animate-spin" />}
                  {adding
                    ? "Adding…"
                    : `Add ${pickedCount} ${pickedCount === 1 ? "activity" : "activities"}`}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setPlan(null)}
                  disabled={adding}
                  className="h-11 rounded-full px-5 text-brand-teal hover:bg-brand-mint/30"
                >
                  Discard
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </SectionCard>
  );
}
