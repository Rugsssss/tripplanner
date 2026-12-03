import {
  CalendarDays,
  Megaphone,
  LayoutDashboard,
  Map,
  ReceiptText,
  Route,
  Sparkles,
} from "lucide-react";

const TABS = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Announcements", icon: Megaphone },
  { label: "Itinerary", icon: Route },
  { label: "Calendar", icon: CalendarDays },
  { label: "Map", icon: Map },
  { label: "Expenses", icon: ReceiptText },
  { label: "AI Planner", icon: Sparkles },
];

interface TripTabsProps {
  active: string;
  onChange: (tab: string) => void;
  readOnly?: boolean;
  /** Members of trips that haven't ended get the AI Planner tab. */
  showAi?: boolean;
}

export default function TripTabs({
  active,
  onChange,
  readOnly = false,
  showAi = false,
}: TripTabsProps) {
  const tabs = TABS.filter(
    (tab) =>
      !(readOnly && ["Calendar", "Expenses"].includes(tab.label)) &&
      (showAi || tab.label !== "AI Planner"),
  );

  return (
    <div
      className="relative mt-6 grid w-full gap-1 rounded-2xl border border-brand-teal/15 bg-brand-white/45 p-1.5"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-1.5 left-1.5 rounded-xl bg-brand-teal shadow-sm transition-transform duration-300 ease-out-expo"
        style={{
          width: `calc((100% - 0.75rem - ${tabs.length - 1} * 0.25rem) / ${tabs.length})`,
          transform: `translateX(calc(${Math.max(0, tabs.findIndex((tab) => tab.label === active))} * (100% + 0.25rem)))`,
        }}
      />
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const selected = active === tab.label;

        return (
          <button
            key={tab.label}
            type="button"
            onClick={() => onChange(tab.label)}
            // The visible label is hidden on phones; this keeps the tab named.
            aria-label={tab.label}
            aria-pressed={selected}
            className={
              selected
                ? "relative flex min-w-0 items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold text-brand-white outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-yellow"
                : "relative flex min-w-0 items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-medium text-brand-ink outline-none transition-colors duration-200 hover:bg-brand-white/60 focus-visible:ring-2 focus-visible:ring-brand-yellow"
            }
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
