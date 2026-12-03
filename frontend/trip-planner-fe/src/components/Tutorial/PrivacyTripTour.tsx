import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";

const privacyTripTour: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "You're almost done. The final step is choosing who can access your trip.",
  },

  {
    target: '[data-tour="visibility-private"]',
    content:
      "Private trips can only be viewed by people you invite.",
    placement: "left",
  },

  {
    target: '[data-tour="visibility-public"]',
    content:
      "Public trips can be discovered by other travellers and copied as inspiration.",
    placement: "right",
  },

  {
    target: '[data-tour="visibility-info"]',
    content:
      "Don't worry, you can change these settings later from the trip settings page.",
    placement: "top",
  },

  {
    target: '[data-tour="create-trip-submit"]',
    content:
      "Everything is ready. Create your trip and start planning.",
    placement: "top",
  },
];

function PrivacyTourToolTip(props: TooltipRenderProps) {
  const { user } = useCurrentUser();
  const TOUR_STORAGE_KEY = `tour-privacy-trip-complete-${user?.id}`;
  return (
    <TourTooltip
      {...props}
      storageKey={TOUR_STORAGE_KEY}
    />
  );
}

export default function PrivacyTripTour() {
  const { user } = useCurrentUser();
  const TOUR_STORAGE_KEY = `tour-privacy-trip-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={privacyTripTour}
      continuous
      tooltipComponent={PrivacyTourToolTip}
      locale={{
        next: "Next",
        back: "Back",
        last: "Create Trip",
        skip: "Skip Tour",
      }}
    />
  );
}