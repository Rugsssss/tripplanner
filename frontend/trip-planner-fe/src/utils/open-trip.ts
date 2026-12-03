import { flushSync } from "react-dom";
import type { NavigateFunction } from "react-router-dom";

import { loadTripView } from "@/routes/pages";

/** View-transition name shared by the clicked card's photo and the trip header photo. */
export const TRIP_HERO = "trip-hero";

/** Passed to the trip page so its header can render before the trip loads. */
export interface TripPageState {
  heroImage?: string;
  name?: string;
  destination?: string;
  /** Tab to open on, e.g. "AI Planner" after creating a trip. */
  tab?: string;
}

/** Resolves once `selector` is in the DOM, or after `timeoutMs` regardless. */
function waitForElement(selector: string, timeoutMs: number) {
  return new Promise<void>((resolve) => {
    const deadline = performance.now() + timeoutMs;
    const check = () => {
      if (document.querySelector(selector) || performance.now() > deadline) resolve();
      else requestAnimationFrame(check);
    };
    check();
  });
}

/**
 * Opens a trip page, morphing the clicked card's photo into the page header
 * where the browser supports View Transitions. `card` is the clicked element;
 * its photo is the descendant marked `data-trip-image`.
 */
export async function openTrip(
  navigate: NavigateFunction,
  trip: { id: number; name: string; destination?: string | null },
  card?: Element | null,
  imageSrc?: string | null,
) {
  const to = `/trip/${trip.id}`;
  const state: TripPageState = {
    name: trip.name,
    destination: trip.destination ?? undefined,
    heroImage: imageSrc ?? undefined,
  };
  const photo = card?.querySelector<HTMLElement>("[data-trip-image]");

  const animate =
    photo &&
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!animate) {
    navigate(to, { state });
    return;
  }

  // The trip page is code-split. Download it before freezing the screen for
  // the transition, then let the transition wait until the new header's photo
  // has rendered, so it never captures a blank page.
  await loadTripView();
  photo.style.viewTransitionName = TRIP_HERO;
  document.startViewTransition(async () => {
    flushSync(() => navigate(to, { state }));
    window.scrollTo(0, 0);
    await waitForElement("[data-trip-image]", 1000);
  });
}
