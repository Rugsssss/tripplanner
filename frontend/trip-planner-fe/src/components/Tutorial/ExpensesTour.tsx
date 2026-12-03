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
      "💰 Keep track of shared trip spending and automatically calculate who owes what.",
  },
  {
    target: '[data-tour="expense-add"]',
    content:
      "Add a shared expense such as accommodation, meals, transport or attraction tickets.",
  },
  {
    target: '[data-tour="expense-summary"]',
    content:
      "Quickly view total trip spending and your personal balance.",
  },
  {
    target: '[data-tour="expense-list"]',
    content:
      "Every recorded expense appears here with payer and participant information.",
  },
  {
    target: '[data-tour="group-balances"]',
    content:
      "Balances are calculated automatically to show who owes money and who should be reimbursed.",
  },
  {
    target: "body",
    placement: "center",
    content:
      "🎉 You're ready to manage shared trip expenses.",
  },
];

function ExpensesTourTooltip(
  props: TooltipRenderProps,
) {
  const { user } = useCurrentUser();

  return (
    <TourTooltip
      {...props}
      storageKey={`tour-expenses-complete-${user?.id}`}
    />
  );
}

export default function ExpensesTour() {
  const { user } = useCurrentUser();

  const TOUR_STORAGE_KEY =
    `tour-expenses-complete-${user?.id}`;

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
      tooltipComponent={ExpensesTourTooltip}
      locale={{
        next: "Next",
        back: "Back",
        last: "Start Tracking",
        skip: "Skip Tour",
      }}
    />
  );
}
