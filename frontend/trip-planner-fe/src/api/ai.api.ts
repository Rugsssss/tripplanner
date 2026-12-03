// AI planner endpoints (Gemini, called by the backend). They only suggest;
// adding a suggestion goes through createTripItem like any other activity.

import { apiGet, apiPost } from "@/api/http";
import type { CreateTripItemRequest } from "@/types/tripItem";

export type AiPace = "RELAXED" | "BALANCED" | "PACKED";
export type AiBudgetLevel = "BUDGET" | "MID" | "LUXURY";
export type AiCategory = "FOOD" | "SIGHTS";

export interface AiSuggestedItem {
  title: string;
  itemType: string;
  location: string | null;
  /** null for recommendations; the user picks the day. */
  itemDate: string | null;
  itemTime: string | null;
  durationMinutes: number | null;
  estimatedCost: number | null;
  notes: string | null;
  /** Wikipedia article about the place, used only to find a photo. */
  wikipediaTitle: string | null;
}

export interface AiItinerary {
  summary: string;
  currency: string;
  items: AiSuggestedItem[];
}

export interface AiRecommendations {
  currency: string;
  places: AiSuggestedItem[];
}

export interface AiBudget {
  currency: string;
  budgetLevel: AiBudgetLevel;
  travellers: number;
  days: number;
  perPersonPerDay: {
    accommodation: number;
    food: number;
    transport: number;
    activities: number;
  };
  perPersonPerDayTotal: number;
  tripTotal: number;
  plannedSoFar: number;
  tips: string[];
}

export function getAiStatus(): Promise<{ enabled: boolean }> {
  return apiGet("/api/ai/status");
}

export function draftItinerary(
  tripId: string,
  body: { interests?: string; pace?: AiPace; budgetLevel?: AiBudgetLevel },
): Promise<AiItinerary> {
  return apiPost(`/api/trips/${tripId}/ai/itinerary`, body);
}

export function getRecommendations(
  tripId: string,
  body: { category: AiCategory; query?: string },
): Promise<AiRecommendations> {
  return apiPost(`/api/trips/${tripId}/ai/recommendations`, body);
}

export function estimateBudget(
  tripId: string,
  body: { budgetLevel?: AiBudgetLevel; travellers?: number },
): Promise<AiBudget> {
  return apiPost(`/api/trips/${tripId}/ai/budget`, body);
}

/**
 * Turns a suggestion into a create-activity request, scheduled on `date` if
 * it has no date of its own.
 *
 * AI prices are per person, but an activity's estimated cost is for the whole
 * group (it pre-fills the shared expense), so the cost is multiplied by
 * `groupSize` and the per-person price is kept in the notes.
 */
export function toTripItemRequest(
  item: AiSuggestedItem,
  { date, groupSize }: { date?: string; groupSize: number },
): CreateTripItemRequest {
  const itemDate = item.itemDate ?? date;
  if (!itemDate) throw new Error("A date is needed to add this suggestion");

  const people = Math.max(1, groupSize);
  const perPerson = item.estimatedCost;
  const priceNote =
    perPerson != null && perPerson > 0 && people > 1
      ? ` About $${perPerson.toFixed(2)} per person.`
      : "";
  const suffix = `${priceNote} (Suggested by AI)`;
  const notes = item.notes ? `${item.notes.slice(0, 1000 - suffix.length - 1)}${suffix}` : suffix.trim();

  return {
    title: item.title,
    itemType: item.itemType,
    itemDate,
    ...(item.location ? { location: item.location } : {}),
    // Backend times arrive as HH:mm:ss; the activity form uses HH:mm.
    ...(item.itemTime ? { itemTime: item.itemTime.slice(0, 5) } : {}),
    ...(item.durationMinutes ? { durationMinutes: item.durationMinutes } : {}),
    ...(perPerson != null ? { estimatedCost: Math.round(perPerson * people * 100) / 100 } : {}),
    notes,
  };
}

export interface AiTripDraft {
  reply: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  description: string;
}

export function draftTripDetails(message: string): Promise<AiTripDraft> {
  return apiPost("/api/ai/trip-draft", { message });
}
