import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";

const tripViewTour: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "✈️ Welcome to your trip workspace. Everything needed to plan, organise and collaborate lives here.",
  },

  {
    target: '[data-tour="trip-header"]',
    content:
      "This is your trip overview, including destination, dates and key information.",
    placement: "bottom",
  },

  {
    target: '[data-tour="trip-tabs"]',
    content:
      "Navigate between the overview, announcements, itinerary, calendar, map and expenses using these tabs.",
    placement: "bottom",
  },

  {
    target: '[data-tour="trip-stats"]',
    content:
      "Quickly see traveller count, trip length, planned activities and estimated costs.",
    placement: "top",
  },

  {
    target: '[data-tour="trip-next-up"]',
    content:
      "Keep track of upcoming activities and the next things happening on your trip.",
    placement: "top",
  },

  {
    target: '[data-tour="trip-map"]',
    content:
      "Visualise activities and destinations on the interactive trip map.",
    placement: "left",
  },

  {
    target: '[data-tour="trip-members"]',
    content:
      "Manage the people involved in the trip and collaborate with your travel group.",
    placement: "right",
  },

  {
    target: '[data-tour="add-activity"]',
    content:
      "Add destinations, restaurants, attractions and other activities to the itinerary.",
    placement: "left",
  },

  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to start planning and collaborating on your trip.",
  },
];

function TripViewTourTooltip(
  props: TooltipRenderProps,
) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-trip-view-complete-${user?.id}`}
    />
  );
}

export default function TripViewTour() {
  const { user } = useCurrentUser();
  const TOUR_STORAGE_KEY =
    `tour-trip-view-complete-${user?.id}`;
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={tripViewTour}
      continuous
      tooltipComponent={
        TripViewTourTooltip
      }
      locale={{
        next: "Next",
        back: "Back",
        last: "Start Planning",
        skip: "Skip Tour",
      }}
    />
  );
}