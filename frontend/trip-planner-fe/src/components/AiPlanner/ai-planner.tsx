import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { getAiStatus } from "@/api/ai.api";
import { ApiError } from "@/api/http";
import type { Trip } from "@/types/trip";
import type { TripItem } from "@/types/tripItem";
import { tripDates } from "./ai-utils";
import BudgetEstimate from "./budget-estimate";
import ItineraryDrafter from "./itinerary-drafter";
import PlacePicks from "./place-picks";

/**
 * The trip page's "AI Planner" tab: itinerary drafting, food & sights picks
 * and a budget estimate, all powered by Gemini through the backend.
 */
export default function AiPlanner({
  trip,
  memberCount,
  onItemsAdded,
}: {
  trip: Trip;
  memberCount: number;
  /** Called with the activities that were created, so the trip page can highlight them. */
  onItemsAdded: (items: TripItem[]) => void;
}) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    let live = true;
    getAiStatus()
      .then((status) => live && setEnabled(status.enabled))
      .catch((err) => {
        if (!live) return;
        setSignedOut(err instanceof ApiError && err.isUnauthorized);
        setEnabled(false);
      });
    return () => {
      live = false;
    };
  }, []);

  const tripId = String(trip.id);
  const dates = tripDates(trip.startDate, trip.endDate);
  const groupSize = Math.max(1, memberCount);

  return (
    <div className="mt-7">
      <div className="flex items-center gap-3">
        <Sparkles className="size-5 text-brand-teal" />
        <p className="text-sm text-brand-ink">
          Suggestions come from Google Gemini, an AI model, and can be out of date or wrong. Check
          opening hours and prices before you go. Nothing is added to your trip until you choose it.
        </p>
      </div>

      {enabled === null && (
        <p className="mt-6 inline-flex items-center gap-2 text-sm text-brand-ink">
          <Loader2 className="size-4 animate-spin" />
          Checking the AI planner…
        </p>
      )}

      {signedOut && (
        <div className="mt-6 rounded-3xl bg-brand-white p-7 shadow-sm">
          <h2 className="text-xl font-semibold text-brand-deep">Your session has ended</h2>
          <p className="mt-2 text-sm leading-6 text-brand-ink">
            Please log out and sign in again to use the AI planner.
          </p>
        </div>
      )}

      {enabled === false && !signedOut && (
        <div className="mt-6 rounded-3xl bg-brand-white p-7 shadow-sm">
          <h2 className="text-xl font-semibold text-brand-deep">The AI planner isn't switched on</h2>
          <p className="mt-2 text-sm leading-6 text-brand-ink">
            This TripPlanner server doesn't have a Gemini API key. Whoever runs it can add one as
            the <code className="rounded bg-brand-mint/40 px-1">GEMINI_API_KEY</code> environment
            variable (see <code className="rounded bg-brand-mint/40 px-1">.env.example</code>).
          </p>
        </div>
      )}

      {enabled && (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <ItineraryDrafter
            tripId={tripId}
            destination={trip.destination}
            dayCount={dates.length}
            groupSize={groupSize}
            onItemsAdded={onItemsAdded}
          />
          <BudgetEstimate tripId={tripId} hasDates={dates.length > 0} memberCount={groupSize} />
          <PlacePicks
            tripId={tripId}
            destination={trip.destination}
            dates={dates}
            groupSize={groupSize}
            onItemsAdded={onItemsAdded}
            className="xl:col-span-2"
          />
        </div>
      )}
    </div>
  );
}
