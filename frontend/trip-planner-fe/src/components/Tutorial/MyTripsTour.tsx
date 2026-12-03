import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";

const myTripsTour: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "✈️ Welcome to My Trips. This is where all of your travel plans are organised.",
  },

  {
    target: '[data-tour="new-trip"]',
    content:
      "Create a brand new trip and start planning with friends.",
    placement: "left",
  },

  {
    target: '[data-tour="trip-filters"]',
    content:
      "Filter your trips by Live, Upcoming, or Past status.",
    placement: "bottom",
  },

  {
    target: '[data-tour="trips-content"]',
    content:
      "All of your trips appear here. Open a trip to manage itineraries, availability, expenses, and more.",
    placement: "top",
  },

  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to manage your travels and create new adventures.",
  },
];

function MyTripsTourTooltip(
  props: TooltipRenderProps
) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-my-trips-complete-${user?.id}`}
    />
  );
}

export default function MyTripsTour() {
  const { user } = useCurrentUser();

  const TOUR_STORAGE_KEY =
    `tour-my-trips-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={myTripsTour}
      continuous
      tooltipComponent={
        MyTripsTourTooltip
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