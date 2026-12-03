import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";

const steps: Step[] = [
  {
    target: '[data-tour="announcement-intro"]',
    placement: "bottom",
    content:
      "📣 Use announcements to share important updates with everyone on your trip.",
  },
  {
    target: '[data-tour="announcement-form"]',
    content:
      "Members can post an announcement with a short title and details for the group.",
  },
  {
    target: '[data-tour="announcement-list"]',
    content:
      "Announcements appear here with their posting time. Use Edit or Delete to manage your updates.",
  },
  {
    target: "body",
    placement: "center",
    content:
      "🎉 You’re ready to keep your trip group in the loop.",
  },
];

function AnnouncementsTourTooltip(props: TooltipRenderProps) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-announcements-complete-${user?.id}`}
    />
  );
}

export default function AnnouncementsTour() {
  const { user } = useCurrentUser();
  const storageKey = `tour-announcements-complete-${user?.id}`;
  const run = useFirstTimeTour(
    storageKey,
    shouldShowTour(user?.id, storageKey),
  );

  return (
    <Joyride
      run={run}
      steps={steps}
      continuous
      tooltipComponent={AnnouncementsTourTooltip}
      locale={{
        next: "Next",
        back: "Back",
        last: "Start Sharing",
        skip: "Skip Tour",
      }}
    />
  );
}
