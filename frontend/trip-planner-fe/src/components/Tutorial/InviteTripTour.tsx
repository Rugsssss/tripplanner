import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";

const inviteTripTour: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "Now it's time to invite people to collaborate on your trip.",
  },
  {
    target: '[data-tour="travel-group"]',
    content:
      "This summary shows how many travellers have been added to the trip so far.",
    placement: "bottom",
  },
  {
    target: '[data-tour="invite-search"]',
    content:
      "Search for friends by name or username.",
    placement: "bottom",
  },
  {
    target: '[data-tour="invite-results"]',
    content:
      "Select people you'd like to invite to help plan the trip.",
    placement: "top",
  },
  {
    target: '[data-tour="invite-continue"]',
    content:
      "When you're ready, continue to choose your trip's visibility settings.",
    placement: "top",
  },
];

function InviteTourToolTip(props: TooltipRenderProps) {
     const { user } = useCurrentUser();
    const TOUR_STORAGE_KEY = `tour-invite-trip-complete-${user?.id}`;
  return (
    <TourTooltip
      {...props}
      storageKey={TOUR_STORAGE_KEY}
    />
  );
}

export default function InviteTripTour() {
    const { user } = useCurrentUser();
    const TOUR_STORAGE_KEY = `tour-invite-trip-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={inviteTripTour}
      tooltipComponent={InviteTourToolTip}
      continuous
      locale={{
        next: "Next",
        back: "Back",
        last: "Choose Visibility",
        skip: "Skip Tour",
      }}
    />
  );
}