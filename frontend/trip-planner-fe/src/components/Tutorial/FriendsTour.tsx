import { Joyride } from "react-joyride";
import type { Step, TooltipRenderProps } from "react-joyride";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstTimeTour } from "@/hooks/useFirstTimeTour";
import TourTooltip from "./TourToolTip";
import { shouldShowTour } from "./tour-preferences";

const friendsTour: Step[] = [
  {
    target: "body",
    placement: "center",
    content:
      "👋 Welcome to Friends. Build your travel network and keep up with what others are planning.",
  },

  {
    target: '[data-tour="friends-search"]',
    content:
      "Search for travellers by name or username and start building your network.",
    placement: "bottom",
  },

  {
    target: '[data-tour="friends-stats"]',
    content:
      "Track how many people you follow, who follows you, and how many trips are visible through your network.",
    placement: "bottom",
  },

  {
    target: '[data-tour="discover-people"]',
    content:
      "Discover new people and follow travellers whose trips interest you.",
    placement: "top",
  },

  {
    target: '[data-tour="following-list"]',
    content:
      "People you follow appear here. Their public trips will show throughout the app.",
    placement: "right",
  },

  {
    target: '[data-tour="followers-list"]',
    content:
      "These travellers follow your public plans. Follow them back to grow your network.",
    placement: "left",
  },

  {
    target: '[data-tour="friends-activity"]',
    content:
      "See public trips and travel activity from people you follow.",
    placement: "top",
  },

  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to connect with other travellers and discover new trip ideas.",
  },
];

function FriendsTourTooltip(props: TooltipRenderProps) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-friends-complete-${user?.id}`}
    />
  );
}

export default function FriendsTour() {
  const { user } = useCurrentUser();

  const TOUR_STORAGE_KEY =
    `tour-friends-complete-${user?.id}`;

  // show the tour once the user is known, until they finish it
  const run = useFirstTimeTour(
    TOUR_STORAGE_KEY,
    shouldShowTour(user?.id, TOUR_STORAGE_KEY),
  );

  return (
    <Joyride
      run={run}
      steps={friendsTour}
      continuous
      tooltipComponent={FriendsTourTooltip}
      locale={{
        next: "Next",
        back: "Back",
        last: "Start Connecting",
        skip: "Skip Tour",
      }}
    />
  );
}