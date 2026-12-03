import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";


const createTripTour: Step[] = [
    {
    target: "body",
    placement: "center",
    content:
        "Let's create your first trip. This quick walkthrough will show you where to enter trip details, invite friends, and configure visibility.",
    },
  {
    target: '[data-tour="create-trip-progress"]',
    content:
      "Track your progress as you move through each step of trip creation.",
    placement: "bottom",
  },
  {
    target: '[data-tour="trip-destination"]',
    content:
      "Start by selecting the destination your group is travelling to.",
    placement: "right",
  },
  {
    target: '[data-tour="trip-name"]',
    content:
      "Give your trip a memorable name so everyone can quickly recognise it.",
    placement: "right",
  },
  {
    target: '[data-tour="trip-dates"]',
    content:
      "Choose the start and end dates for the trip.",
    placement: "top",
  },
  {
    target: '[data-tour="trip-continue"]',
    content:
      "Once you've completed the essentials, continue to the invitation step.",
    placement: "top",
  }
];

function CreateTripTourToolTrip(props: TooltipRenderProps) {
    const { user } = useCurrentUser();
    const TOUR_STORAGE_KEY = `tour-create-trip-complete-${user?.id}`;
  return (
    <TourTooltip
      {...props}
      storageKey={TOUR_STORAGE_KEY}
    />
  );
}


export default function CreateTripTour() {
    const { user } = useCurrentUser();
    const TOUR_STORAGE_KEY = `tour-create-trip-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={createTripTour}
      continuous
        tooltipComponent={CreateTripTourToolTrip}
      locale={{
        next: "Next",
        back: "Back",
        last: "Continue Setup",
        skip: "Skip Tour",
      }}
    />
  );
}