import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AddAvailabilityForm from "@/components/AddAvailability/add-availability-form";
import { useAvailability } from "@/hooks/useAvailability";
import { useTripItems } from "@/hooks/useTripItems";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { deleteAvailability } from "@/api/availability.api";
import type { Availability, AvailabilityOverlap } from "@/types/availability";
import type { TripItem } from "@/types/tripItem";

interface AvailabilityCalendarProps {
  tripId: string;
  tripStartDate?: string;
  tripEndDate?: string;
  readOnly?: boolean;
}

type CalendarView = "day" | "week" | "month";

const START_HOUR = 6;
const END_HOUR = 23;
const HOUR_HEIGHT = 64;
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, index) => START_HOUR + index
);
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MEMBER_COLOURS = [
  { background: "#dff5ee", border: "#4b9d83", text: "#173e34" },
  { background: "#fff0cf", border: "#df9f35", text: "#5b4012" },
  { background: "#eee7ff", border: "#8f74d8", text: "#3e2f6b" },
  { background: "#ffe3e3", border: "#d76d6e", text: "#6f2c2d" },
  { background: "#e1f0ff", border: "#6a9ed1", text: "#294d72" },
];

export default function AvailabilityCalendar({
  tripId,
  tripStartDate,
  tripEndDate,
  readOnly = false,
}: AvailabilityCalendarProps) {
  const {
    availability,
    overlaps,
    loading,
    error,
    unauthenticated,
    refetch,
  } = useAvailability(tripId);
  const { items, loading: itemsLoading } = useTripItems(tripId);
  const { user } = useCurrentUser();

  const initialDate = tripStartDate
    ? new Date(`${tripStartDate}T00:00:00`)
    : new Date();

  const [view, setView] = useState<CalendarView>("week");
  const [cursor, setCursor] = useState(initialDate);
  const [showForm, setShowForm] = useState(false);
  const [editingSlot, setEditingSlot] = useState<Availability | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const weekStart = useMemo(() => startOfWeek(cursor), [cursor]);
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart]
  );

  const visibleDates = view === "day" ? [cursor] : weekDates;
  const ownAvailability = availability.filter((slot) => slot.userId === user?.id);

  function move(direction: number) {
    setCursor((current) => {
      if (view === "day") return addDays(current, direction);
      if (view === "week") return addDays(current, direction * 7);
      return new Date(current.getFullYear(), current.getMonth() + direction, 1);
    });
  }

  function goToday() {
    setCursor(new Date());
  }

  function openCreate() {
    setEditingSlot(null);
    setShowForm(true);
  }

  function openEdit(slot: Availability) {
    setEditingSlot(slot);
    setShowForm(true);
  }

  async function removeSlot(slot: Availability) {
    if (!window.confirm("Delete this availability slot?")) return;
    setDeletingId(slot.id);
    try {
      await deleteAvailability(slot.id);
      refetch();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
            Shared schedule
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-brand-deep">
            Calendar
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-brand-ink">
            See activities and everyone&apos;s free time together. Week view is the default so you can actually spot gaps in the plan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-brand-teal/15 bg-brand-white/45 p-1"   data-tour="calendar-view-switch">
            {(["day", "week", "month"] as CalendarView[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={
                  view === option
                    ? "rounded-full bg-brand-teal px-4 py-2 text-sm font-semibold capitalize text-brand-white"
                    : "rounded-full px-4 py-2 text-sm font-medium capitalize text-brand-ink hover:bg-brand-white/60"
                }
              >
                {option}
              </button>
            ))}
          </div>

          {!readOnly && (
            <Button
              onClick={openCreate}
              className="h-11 rounded-full bg-brand-yellow px-5 font-semibold text-brand-deep hover:bg-brand-yellow/90"
              data-tour="calendar-add"
            >
              <Plus className="size-4" /> Add availability
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={goToday}
            className="rounded-full border-brand-teal/20 bg-brand-white/70 text-brand-deep"
          >
            Today
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => move(-1)}
            className="rounded-full text-brand-teal hover:bg-brand-white/50"
            aria-label="Previous"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => move(1)}
            className="rounded-full text-brand-teal hover:bg-brand-white/50"
            aria-label="Next"
          >
            <ChevronRight className="size-4" />
          </Button>
          <h3 className="ml-1 text-xl font-semibold text-brand-deep">
            {calendarTitle(view, cursor, weekStart)}
          </h3>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-brand-ink">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-brand-yellow" /> Activity
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-brand-mint ring-1 ring-brand-teal/25" /> Availability
          </span>
        </div>
      </div>

      {!readOnly && showForm && (
        <div className="mt-5 max-w-2xl">
          <AddAvailabilityForm
            tripId={tripId}
            initialValue={editingSlot}
            tripStartDate={tripStartDate}
            tripEndDate={tripEndDate}
            onSuccess={() => {
              setShowForm(false);
              setEditingSlot(null);
              refetch();
            }}
            onCancel={() => {
              setShowForm(false);
              setEditingSlot(null);
            }}
          />
        </div>
      )}

      {unauthenticated ? (
        <div className="mt-6 rounded-3xl bg-brand-white/50 p-8 text-brand-deep">
          Sign in to view and share trip availability.
        </div>
      ) : loading || itemsLoading ? (
        <Skeleton className="mt-6 h-[650px] w-full rounded-3xl" />
      ) : error ? (
        <div className="mt-6 rounded-3xl bg-brand-coral/10 p-6 text-brand-danger">
          {error}
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div>
            {view === "month" ? (
              <MonthView cursor={cursor} items={items} availability={availability} />
            ) : (
              <div data-tour="calendar-grid">
                <TimeGrid
                  dates={visibleDates}
                  items={items}
                  availability={availability}
                />
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <BestTimes overlaps={overlaps} dates={visibleDates} />

            <section className="rounded-3xl bg-brand-white p-5 shadow-sm" data-tour="calendar-personal">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-brand-deep">Your availability</h3>
                  <p className="mt-1 text-xs text-brand-ink">
                    {readOnly
                      ? "The time you shared for this trip."
                      : "Edit or remove the time you shared."}
                  </p>
                </div>
                <Clock3 className="size-5 text-brand-teal" />
              </div>

              <div className="mt-4 space-y-2">
                {ownAvailability.length === 0 ? (
                  <p className="rounded-2xl bg-brand-mint/20 p-4 text-sm text-brand-ink">
                    You haven&apos;t shared any free time yet.
                  </p>
                ) : (
                  ownAvailability.slice(0, 8).map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center gap-3 rounded-2xl bg-brand-mint/20 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-brand-deep">
                          {formatShortDate(slot.date)}
                        </p>
                        <p className="mt-0.5 text-xs text-brand-ink">
                          {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                        </p>
                      </div>

                      {!readOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(slot)}
                            className="grid size-8 place-items-center rounded-full text-brand-teal hover:bg-brand-mint"
                            aria-label="Edit availability"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === slot.id}
                            onClick={() => removeSlot(slot)}
                            className="grid size-8 place-items-center rounded-full text-brand-danger hover:bg-brand-coral/10 disabled:opacity-50"
                            aria-label="Delete availability"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </section>
  );
}

function TimeGrid({
  dates,
  items,
  availability,
}: {
  dates: Date[];
  items: TripItem[];
  availability: Availability[];
}) {
  const columns = dates.length;

  return (
    <div className="overflow-x-auto rounded-3xl bg-brand-white shadow-sm">
      <div style={{ minWidth: columns === 7 ? 900 : 420 }}>
        <div
          className="grid border-b border-brand-teal/10"
          style={{ gridTemplateColumns: `72px repeat(${columns}, minmax(0, 1fr))` }}
        >
          <div />
          {dates.map((date) => {
            const today = isSameDate(date, new Date());
            return (
              <div
                key={toIsoDate(date)}
                className="border-l border-brand-teal/10 px-3 py-4 text-center"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-teal/70">
                  {date.toLocaleDateString("en-AU", { weekday: "short" })}
                </p>
                <div
                  className={
                    today
                      ? "mx-auto mt-1 grid size-9 place-items-center rounded-full bg-brand-teal text-sm font-semibold text-brand-white"
                      : "mx-auto mt-1 grid size-9 place-items-center text-sm font-semibold text-brand-deep"
                  }
                >
                  {date.getDate()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid" style={{ gridTemplateColumns: `72px repeat(${columns}, minmax(0, 1fr))` }}>
          <div className="relative border-r border-brand-teal/10" style={{ height: HOURS.length * HOUR_HEIGHT }}>
            {HOURS.map((hour, index) => (
              <div
                key={hour}
                className="absolute right-3 text-[11px] text-brand-ink/60"
                style={{ top: index * HOUR_HEIGHT - 7 }}
              >
                {formatHour(hour)}
              </div>
            ))}
          </div>

          {dates.map((date) => {
            const iso = toIsoDate(date);
            const dayItems = items.filter((item) => item.itemDate === iso);
            const daySlots = availability.filter((slot) => slot.date === iso);

            return (
              <div
                key={iso}
                className="relative border-r border-brand-teal/10 last:border-r-0"
                style={{ height: HOURS.length * HOUR_HEIGHT }}
              >
                {HOURS.map((hour, index) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-t border-brand-teal/10"
                    style={{ top: index * HOUR_HEIGHT }}
                  />
                ))}

                {daySlots.map((slot, index) => {
                  const geometry = blockGeometry(
                    slot.startTime,
                    minutesBetween(slot.startTime, slot.endTime)
                  );
                  const colour = MEMBER_COLOURS[index % MEMBER_COLOURS.length];
                  if (!geometry) return null;

                  return (
                    <div
                      key={`availability-${slot.id}`}
                      className="absolute left-1.5 right-1.5 z-[1] overflow-hidden rounded-lg border-l-4 px-2 py-1 text-[10px] opacity-70"
                      style={{
                        top: geometry.top,
                        height: geometry.height,
                        background: colour.background,
                        borderColor: colour.border,
                        color: colour.text,
                      }}
                      title={`${slot.userName}: ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}`}
                    >
                      <strong className="block truncate">{slot.userName}</strong>
                      <span className="truncate">Free</span>
                    </div>
                  );
                })}

                {dayItems.map((item, index) => {
                  if (!item.itemTime) return null;
                  const geometry = blockGeometry(
                    item.itemTime,
                    item.durationMinutes ?? 60
                  );
                  if (!geometry) return null;

                  return (
                    <div
                      key={`activity-${item.id}`}
                      className="absolute left-2 right-2 z-[5] overflow-hidden rounded-xl border-l-4 border-brand-teal bg-brand-yellow px-2.5 py-2 text-brand-deep shadow-sm"
                      style={{
                        top: geometry.top + index * 2,
                        height: Math.max(geometry.height, 42),
                      }}
                      title={`${item.title} · ${formatTime(item.itemTime)}`}
                    >
                      <p className="truncate text-[11px] font-semibold">{item.title}</p>
                      <p className="mt-0.5 truncate text-[10px] opacity-80">
                        {formatTime(item.itemTime)}
                        {item.durationMinutes ? ` · ${formatDuration(item.durationMinutes)}` : ""}
                      </p>
                    </div>
                  );
                })}

                {dayItems
                  .filter((item) => !item.itemTime)
                  .map((item, index) => (
                    <div
                      key={`all-day-${item.id}`}
                      className="absolute left-2 right-2 z-[6] rounded-lg bg-brand-teal px-2 py-1 text-[10px] font-semibold text-brand-white"
                      style={{ top: 6 + index * 26 }}
                      title={`${item.title} · no start time`}
                    >
                      <span className="block truncate">All day · {item.title}</span>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MonthView({
  cursor,
  items,
  availability,
}: {
  cursor: Date;
  items: TripItem[];
  availability: Availability[];
}) {
  const cells = monthCells(cursor);

  return (
    <div className="overflow-hidden rounded-3xl bg-brand-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-brand-teal/10">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-brand-teal/70"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((date) => {
          const iso = toIsoDate(date);
          const currentMonth = date.getMonth() === cursor.getMonth();
          const dayItems = items.filter((item) => item.itemDate === iso);
          const daySlots = availability.filter((slot) => slot.date === iso);

          return (
            <div
              key={iso}
              className="min-h-[120px] border-b border-r border-brand-teal/10 p-2 last:border-r-0"
            >
              <span
                className={
                  currentMonth
                    ? "text-xs font-semibold text-brand-deep"
                    : "text-xs text-brand-ink/35"
                }
              >
                {date.getDate()}
              </span>

              <div className="mt-2 space-y-1">
                {dayItems.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="truncate rounded-md bg-brand-yellow px-2 py-1 text-[10px] font-semibold text-brand-deep"
                  >
                    {item.itemTime ? `${item.itemTime.slice(0, 5)} ` : ""}
                    {item.title}
                  </div>
                ))}

                {daySlots.length > 0 && (
                  <div className="truncate rounded-md bg-brand-mint/60 px-2 py-1 text-[10px] text-brand-deep">
                    {daySlots.length} free-time {daySlots.length === 1 ? "slot" : "slots"}
                  </div>
                )}

                {dayItems.length > 2 && (
                  <p className="text-[10px] text-brand-ink">+{dayItems.length - 2} more</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BestTimes({
  overlaps,
  dates,
}: {
  overlaps: AvailabilityOverlap[];
  dates: Date[];
}) {
  const visible = new Set(dates.map(toIsoDate));
  const best = overlaps
    .filter((overlap) => visible.has(overlap.date))
    .sort((a, b) => {
      if (b.availableCount !== a.availableCount) {
        return b.availableCount - a.availableCount;
      }
      return `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`);
    })
    .slice(0, 4);

  return (
    <section className="rounded-3xl bg-brand-teal p-5 text-brand-white shadow-sm" data-tour="calendar-overlaps">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-yellow text-brand-deep">
          <Users className="size-4" />
        </div>
        <div>
          <h3 className="font-semibold">Best group times</h3>
          <p className="mt-0.5 text-xs text-brand-mint">Calculated from shared availability</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {best.length === 0 ? (
          <p className="rounded-2xl bg-white/5 p-4 text-sm text-brand-mint">
            Add more availability to discover overlapping free time.
          </p>
        ) : (
          best.map((overlap, index) => (
            <div key={`${overlap.date}-${overlap.startTime}-${index}`} className="rounded-2xl bg-white/[0.08] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">{formatShortDate(overlap.date)}</p>
                <span className="rounded-full bg-brand-yellow px-2.5 py-1 text-[10px] font-semibold text-brand-deep">
                  {overlap.availableCount}/{overlap.totalMembers} free
                </span>
              </div>
              <p className="mt-1 text-xs text-brand-mint">
                {formatTime(overlap.startTime)} – {formatTime(overlap.endTime)}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function blockGeometry(startTime: string, durationMinutes: number) {
  const [hour, minute] = startTime.split(":").map(Number);
  const startMinutes = hour * 60 + minute;
  const dayStart = START_HOUR * 60;
  const dayEnd = (END_HOUR + 1) * 60;

  if (startMinutes >= dayEnd || startMinutes + durationMinutes <= dayStart) {
    return null;
  }

  const visibleStart = Math.max(startMinutes, dayStart);
  const visibleEnd = Math.min(startMinutes + durationMinutes, dayEnd);
  const top = ((visibleStart - dayStart) / 60) * HOUR_HEIGHT;
  const height = Math.max(20, ((visibleEnd - visibleStart) / 60) * HOUR_HEIGHT);

  return { top, height };
}

function minutesBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = result.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  result.setDate(result.getDate() + diff);
  return result;
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function toIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function isSameDate(a: Date, b: Date) {
  return toIsoDate(a) === toIsoDate(b);
}

function monthCells(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

function calendarTitle(view: CalendarView, cursor: Date, weekStart: Date) {
  if (view === "day") {
    return cursor.toLocaleDateString("en-AU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  if (view === "month") {
    return cursor.toLocaleDateString("en-AU", {
      month: "long",
      year: "numeric",
    });
  }

  const end = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === end.getMonth();
  return sameMonth
    ? `${weekStart.getDate()}–${end.getDate()} ${end.toLocaleDateString("en-AU", {
        month: "long",
        year: "numeric",
      })}`
    : `${weekStart.toLocaleDateString("en-AU", {
        day: "numeric",
        month: "short",
      })} – ${end.toLocaleDateString("en-AU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
}

function formatHour(hour: number) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return date.toLocaleTimeString("en-AU", { hour: "numeric" });
}

function formatShortDate(value: string) {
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
