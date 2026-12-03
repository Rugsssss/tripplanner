import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";

const steps: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "🗓️ Build your trip day-by-day using the itinerary timeline.",
  },
  {
    target: '[data-tour="itinerary-add"]',
    content:
      "Add attractions, restaurants, transport and other activities.",
  },
  {
    target: '[data-tour="itinerary-days"]',
    content:
      "Activities are automatically grouped into days to keep the trip organised.",
  },
  {
    target: '[data-tour="itinerary-activity"]',
    content:
      "Each activity can include a time, location, estimated cost and notes.",
  },
  {
    target: '[data-tour="itinerary-timeline"]',
    content:
      "The itinerary acts as the shared plan for everyone travelling together.",
  },
  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to build your travel itinerary.",
  },
];

function ItineraryTourTooltip(
  props: TooltipRenderProps,
) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-itinerary-complete-${user?.id}`}
    />
  );
}

export default function ItineraryTour() {
  const { user } = useCurrentUser();

  const TOUR_STORAGE_KEY =
    `tour-itinerary-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={steps}
      continuous
      tooltipComponent={
        ItineraryTourTooltip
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