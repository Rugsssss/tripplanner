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
      "📅 Coordinate schedules and find time that works for your entire group.",
  },
  {
    target: '[data-tour="calendar-view-switch"]',
    content:
      "Switch between day, week and month views.",
  },
  {
    target: '[data-tour="calendar-add"]',
    content:
      "Share your available time during the trip.",
  },
  {
    target: '[data-tour="calendar-grid"]',
    content:
      "Activities and availability appear together so conflicts and free time are easy to spot.",
  },
  {
    target: '[data-tour="calendar-overlaps"]',
    content:
      "We calculate the best times when the largest number of travellers are free.",
  },
  {
    target: '[data-tour="calendar-personal"]',
    content:
      "Review, edit and remove your own availability here.",
  },
  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to coordinate your plans with the group.",
  },
];

function CalendarTourTooltip(
  props: TooltipRenderProps,
) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-calendar-complete-${user?.id}`}
    />
  );
}

export default function CalendarTour() {
  const { user } = useCurrentUser();

  const TOUR_STORAGE_KEY =
    `tour-calendar-complete-${user?.id}`;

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
        CalendarTourTooltip
      }
      locale={{
        next: "Next",
        back: "Back",
        last: "Start Coordinating",
        skip: "Skip Tour",
      }}
    />
  );
}