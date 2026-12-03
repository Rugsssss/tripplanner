import { CalendarDays, MapPinned, ReceiptText, Users } from "lucide-react";

interface TripStatsProps {
  travellers?: number;
  days: number;
  activities: number;
  plannedCost: number;
}

export default function TripStats({
  travellers,
  days,
  activities,
  plannedCost,
}: TripStatsProps) {
  const stats = [
    travellers !== undefined
      ? { label: "Travellers", value: String(travellers), icon: Users }
      : null,
    { label: "Days", value: String(days), icon: CalendarDays },
    { label: "Activities", value: String(activities), icon: MapPinned },
    {
      label: "Planned activity cost",
      value: plannedCost > 0 ? `$${plannedCost.toFixed(2)}` : "$0.00",
      icon: ReceiptText,
    },
  ].filter(Boolean) as { label: string; value: string; icon: typeof Users }[];

  const desktopColumns = stats.length === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4";

  return (
    <section className={`stagger mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 ${desktopColumns}`}>
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.label}
            className="rounded-3xl bg-brand-teal p-5 text-brand-white shadow-sm sm:p-6"
          >
            <div className="grid size-10 place-items-center rounded-xl bg-brand-mint text-brand-deep">
              <Icon className="size-4" />
            </div>
            <p className="mt-6 text-3xl font-semibold tracking-tight">{stat.value}</p>
            <p className="mt-1 text-sm text-brand-mint">{stat.label}</p>
          </div>
        );
      })}
    </section>
  );
}
