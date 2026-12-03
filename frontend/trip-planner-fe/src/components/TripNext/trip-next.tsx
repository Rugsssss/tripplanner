import {
  Clock3,
  DollarSign,
  MapPin,
  Route,
} from "lucide-react";
import type { TripItem } from "@/types/tripItem";

interface TripNextUpProps {
  items: TripItem[];
}

export default function TripNextUp({ items }: TripNextUpProps) {
  const upcoming = getUpcoming(items).slice(0, 6);

  return (
    <section className="mt-9">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-brand-deep">
            Next up
          </h2>
          <p className="mt-1 text-sm text-brand-ink">
            Your next stops, in order.
          </p>
        </div>

        {upcoming.length > 0 && (
          <span className="hidden rounded-full bg-brand-teal/10 px-3 py-1.5 text-xs font-semibold text-brand-teal sm:inline">
            {upcoming.length} upcoming
          </span>
        )}
      </div>

      {upcoming.length === 0 ? (
        <div className="rounded-3xl border border-brand-teal/15 bg-brand-white/40 px-6 py-9">
          <div className="grid size-11 place-items-center rounded-xl bg-brand-teal text-brand-white">
            <Route className="size-5" />
          </div>
          <p className="mt-4 font-semibold text-brand-deep">Nothing scheduled yet</p>
          <p className="mt-1 text-sm text-brand-ink">
            Add an activity and your journey will appear here.
          </p>
        </div>
      ) : (
        <div className="relative overflow-x-auto pb-3">
          <div className="min-w-max px-2 pt-5">
            <div className="relative flex gap-4">
              <div className="absolute left-8 right-8 top-3 h-0.5 bg-brand-teal/25" />

              {upcoming.map((item, index) => (
                <div key={item.id} className="relative w-[260px] shrink-0 pt-7">
                  <div
                    className={
                      index === 0
                        ? "absolute left-6 top-0 z-10 size-6 rounded-full border-4 border-brand-mint bg-brand-yellow shadow-sm"
                        : "absolute left-6 top-0 z-10 size-6 rounded-full border-4 border-brand-mint bg-brand-teal shadow-sm"
                    }
                  />

                  <article
                    className={
                      index === 0
                        ? "min-h-[190px] rounded-3xl bg-brand-teal p-5 text-brand-white shadow-md"
                        : "min-h-[190px] rounded-3xl bg-brand-white p-5 text-brand-deep shadow-sm"
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={
                          index === 0
                            ? "rounded-full bg-brand-mint px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-deep"
                            : "rounded-full bg-brand-mint/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-deep"
                        }
                      >
                        {formatDate(item.itemDate)}
                      </span>

                      {index === 0 && (
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-yellow">
                          Next
                        </span>
                      )}
                    </div>

                    <h3 className="mt-5 line-clamp-2 text-lg font-semibold tracking-tight">
                      {item.title}
                    </h3>

                    <div
                      className={
                        index === 0
                          ? "mt-4 space-y-2 text-sm text-brand-mint"
                          : "mt-4 space-y-2 text-sm text-brand-ink"
                      }
                    >
                      {item.itemTime && (
                        <p className="flex items-center gap-2">
                          <Clock3 className="size-4 shrink-0" />
                          {formatTime(item.itemTime)}
                          {item.durationMinutes
                            ? ` · ${formatDuration(item.durationMinutes)}`
                            : ""}
                        </p>
                      )}

                      {item.location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="size-4 shrink-0" />
                          <span className="line-clamp-1">{item.location}</span>
                        </p>
                      )}

                      {item.estimatedCost != null && (
                        <p className="flex items-center gap-2">
                          <DollarSign className="size-4 shrink-0" />
                          {Number(item.estimatedCost).toFixed(2)} estimated
                        </p>
                      )}
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function getUpcoming(items: TripItem[]) {
  const now = new Date();

  return [...items]
    .filter((item) => itemDate(item).getTime() >= now.getTime())
    .sort((a, b) => itemDate(a).getTime() - itemDate(b).getTime());
}

function itemDate(item: TripItem) {
  return new Date(`${item.itemDate}T${item.itemTime || "23:59"}`);
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}
