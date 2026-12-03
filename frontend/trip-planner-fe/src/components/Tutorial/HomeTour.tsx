import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";

const steps: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "👋 Welcome to TripPlanner. Let's take a quick tour of the main features.",
  },
  {
    target: '[data-tour="search"]',
    content: "Search for trips, destinations, or friends.",
  },
  {
    target: '[data-tour="next-trips"]',
    content: "These are your upcoming and active trips.",
  },
  {
    target: '[data-tour="friends-planning"]',
    content: "See what the people you follow are planning.",
  },
  {
    target: '[data-tour="discover-trips"]',
    content: "Browse public trips and copy them into your own plans.",
  },
  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to start planning your next adventure!",
  },
];

function HomeTourTooltip(props: TooltipRenderProps) {
  const { user } = useCurrentUser();
  const TOUR_STORAGE_KEY = `trip-home-complete-${user?.id}`
  return (
    <TourTooltip
      {...props}
      storageKey={TOUR_STORAGE_KEY}
    />
  );
}

export default function HomeTour() {
    const { user } = useCurrentUser();
  const TOUR_STORAGE_KEY = `trip-home-complete-${user?.id}`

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
      tooltipComponent={HomeTourTooltip}
      locale={{
        last: "Let's Go",
        next: "Next",
        back: "Back",
        close: "Close",
        skip: "Skip Tour",
      }}
    />
  );
}