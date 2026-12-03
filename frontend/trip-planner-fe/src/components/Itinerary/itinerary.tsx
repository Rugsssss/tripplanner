import { useEffect, useState } from "react";
import {
  CalendarDays,
  CircleCheck,
  Clock3,
  DollarSign,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AddActivityForm from "@/components/AddActivity/add-activity-form";
import { useTripItems } from "@/hooks/useTripItems";
import { deleteTripItem } from "@/api/tripItems.api";
import { logTripItemExpense } from "@/api/expenses.api";
import { useLoggedActivities } from "@/hooks/useLoggedActivities";
import type { TripItem } from "@/types/tripItem";

interface ItineraryProps {
  tripId: string;
  destination?: string;
  tripStartDate?: string;
  tripEndDate?: string;
  readOnly?: boolean;
  ended?: boolean;
  /** Items to highlight as just added (e.g. by the AI planner). */
  highlightIds?: ReadonlySet<number>;
}

const NO_HIGHLIGHTS: ReadonlySet<number> = new Set();

export default function Itinerary({
  tripId,
  destination,
  tripStartDate,
  tripEndDate,
  readOnly = false,
  ended = false,
  highlightIds = NO_HIGHLIGHTS,
}: ItineraryProps) {
  // public previews and finished trips can't be changed
  const canEdit = !readOnly && !ended;
  const { items, loading, error, refetch } = useTripItems(tripId);

  // Bring the first newly added item into view once the list has loaded.
  const firstHighlight = items.find((item) => highlightIds.has(item.id))?.id;
  useEffect(() => {
    if (firstHighlight === undefined) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document
      .querySelector(`[data-item-id="${firstHighlight}"]`)
      ?.scrollIntoView?.({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [firstHighlight]);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<TripItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const { loggedItemIds, refetch: refetchLogged } = useLoggedActivities(
    tripId,
    !readOnly
  );
  const [loggingId, setLoggingId] = useState<number | null>(null);
  const [logError, setLogError] = useState<string | null>(null);

  function openCreate() {
    setEditingItem(null);
    setShowForm(true);
  }

  function openEdit(item: TripItem) {
    setEditingItem(item);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(item: TripItem) {
    if (!window.confirm(`Delete "${item.title}" from the itinerary?`)) return;

    setDeletingId(item.id);
    try {
      await deleteTripItem(tripId, item.id);
      refetch();
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogExpense(item: TripItem) {
    setLoggingId(item.id);
    setLogError(null);
    try {
      await logTripItemExpense(tripId, item.id);
      refetchLogged();
    } catch {
      setLogError(`Could not log "${item.title}" as an expense. Please try again.`);
    } finally {
      setLoggingId(null);
    }
  }

  return (
    <section className="mt-8"   data-tour="itinerary-timeline">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
            {readOnly ? "Public itinerary" : ended ? "Past trip" : "Your plan"}
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-brand-deep">
            Itinerary
          </h2>
          <p className="mt-1 text-sm text-brand-ink">
            {readOnly
              ? "Preview the itinerary before making your own copy."
              : ended
                ? "This trip has ended, so the plan is now read-only."
                : "Build the trip day by day and keep the whole group in sync."}
          </p>
        </div>

        {canEdit && (
        <Button
          data-tour="itinerary-add"
          onClick={() => (showForm ? setShowForm(false) : openCreate())}
          className="h-12 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep shadow-sm hover:bg-brand-yellow/90"
        >
          <Plus className="size-4" />
          {showForm ? "Close" : "Add activity"}
        </Button>
        )}
      </div>

      {canEdit && showForm && (
        <div className="mt-6">
          <AddActivityForm
            tripId={tripId}
            destination={destination}
            tripStartDate={tripStartDate}
            tripEndDate={tripEndDate}
            initialItem={editingItem}
            onSuccess={() => {
              setShowForm(false);
              setEditingItem(null);
              refetch();
              refetchLogged();
            }}
            onCancel={() => {
              setShowForm(false);
              setEditingItem(null);
            }}
          />
        </div>
      )}

      {logError && (
        <div className="mt-6 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
          {logError}
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <LoadingItinerary />
        ) : error ? (
          <div className="rounded-3xl bg-brand-coral/10 p-6 text-sm text-brand-danger">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-[2rem] border border-brand-teal/15 bg-brand-white/45 px-6 py-16 text-center"  >
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-teal text-brand-white" data-tour="itinerary-days">
              <CalendarDays className="size-6" />
            </div>
            <div data-tour="itinerary-activity">
            <h3 className="mt-5 text-xl font-semibold text-brand-deep">No activities yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-brand-ink">
              Add your first activity and start turning the trip into a real plan.
            </p>
            </div>
            {canEdit && (
            <Button
              onClick={openCreate}
              className="mt-6 h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
            >
              <Plus className="size-4" /> Add first activity
            </Button>
            )}
          </div>
        ) : (
          <div className="stagger space-y-10">
            {groupByDate(items).map(([date, dayItems], dayIndex) => (
              <DaySection
                key={date}
                date={date}
                dayIndex={dayIndex}
                items={dayItems}
                deletingId={deletingId}
                onEdit={openEdit}
                onDelete={handleDelete}
                loggedItemIds={loggedItemIds}
                loggingId={loggingId}
                onLogExpense={handleLogExpense}
                readOnly={!canEdit}
                highlightIds={highlightIds}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function DaySection({
  date,
  dayIndex,
  items,
  deletingId,
  onEdit,
  onDelete,
  loggedItemIds,
  loggingId,
  onLogExpense,
  readOnly,
  highlightIds,
}: {
  date: string;
  dayIndex: number;
  items: TripItem[];
  deletingId: number | null;
  onEdit: (item: TripItem) => void;
  onDelete: (item: TripItem) => void;
  loggedItemIds: Set<number>;
  loggingId: number | null;
  onLogExpense: (item: TripItem) => void;
  readOnly: boolean;
  highlightIds: ReadonlySet<number>;
}) {
  return (
    <section>
      <div className="mb-5 flex items-center gap-4">
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-teal text-sm font-semibold text-brand-white">
          {dayIndex + 1}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-teal">
            Day {dayIndex + 1}
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-brand-deep">
            {formatDateHeading(date)}
          </h3>
        </div>
      </div>

      <div className="relative ml-5 border-l-2 border-brand-teal/25 pl-7 sm:ml-6 sm:pl-9">
        <div className="stagger space-y-4">
          {items.map((item, index) => (
            <article
              data-tour="itinerary-activity"
              data-item-id={item.id}
              key={item.id}
              className={`group relative rounded-3xl bg-brand-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:p-6 ${
                highlightIds.has(item.id) ? "just-added" : ""
              }`}
            >
              <span className="absolute -left-[2.23rem] top-8 size-4 rounded-full border-[3px] border-brand-mint bg-brand-yellow sm:-left-[2.73rem]" />

              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="border-0 bg-brand-mint text-brand-deep hover:bg-brand-mint">
                      {item.itemType}
                    </Badge>
                    {index === 0 && (
                      <span className="text-xs font-semibold uppercase tracking-wide text-brand-teal">
                        First stop
                      </span>
                    )}
                  </div>

                  <h4 className="mt-3 text-xl font-semibold tracking-tight text-brand-deep">
                    {item.title}
                  </h4>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-brand-ink">
                    {item.itemTime && (
                      <span className="flex items-center gap-2">
                        <Clock3 className="size-4 text-brand-teal" />
                        {formatTime(item.itemTime)}
                        {item.durationMinutes
                          ? ` · ${formatDuration(item.durationMinutes)}`
                          : ""}
                      </span>
                    )}

                    {item.location && (
                      <span className="flex items-center gap-2">
                        <MapPin className="size-4 text-brand-teal" />
                        {item.location}
                      </span>
                    )}

                    {item.estimatedCost != null && (
                      <span className="flex items-center gap-2">
                        <DollarSign className="size-4 text-brand-teal" />
                        {Number(item.estimatedCost).toFixed(2)}
                      </span>
                    )}

                    {item.bookingUrl && (
                      <a
                        href={item.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 font-semibold text-brand-teal underline-offset-4 hover:underline"
                      >
                        <ExternalLink className="size-4" />
                        Booking
                      </a>
                    )}

                    {!readOnly && Number(item.estimatedCost ?? 0) > 0 && (
                      loggedItemIds.has(item.id) ? (
                        <span className="flex items-center gap-2 text-brand-teal">
                          <CircleCheck className="size-4" />
                          Expense logged
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={loggingId === item.id}
                          onClick={() => onLogExpense(item)}
                          className="flex items-center gap-2 rounded-full bg-brand-mint/45 px-3 py-1 font-semibold text-brand-teal transition hover:bg-brand-mint disabled:opacity-50"
                        >
                          <ReceiptText className="size-4" />
                          Log expense
                        </button>
                      )
                    )}
                  </div>

                  {item.notes && (
                    <p className="mt-4 max-w-3xl text-sm leading-6 text-brand-ink/80">
                      {item.notes}
                    </p>
                  )}
                </div>

                {!readOnly && (
                <div className="flex shrink-0 items-center gap-2 opacity-100 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="grid size-10 place-items-center rounded-full bg-brand-mint/45 text-brand-teal transition hover:bg-brand-mint"
                    aria-label={`Edit ${item.title}`}
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => onDelete(item)}
                    className="grid size-10 place-items-center rounded-full text-brand-danger transition hover:bg-brand-coral/10 disabled:opacity-50"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function LoadingItinerary() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-10 w-64 rounded-xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
    </div>
  );
}

function groupByDate(items: TripItem[]): [string, TripItem[]][] {
  const groups = new Map<string, TripItem[]>();
  for (const item of items) {
    const list = groups.get(item.itemDate) ?? [];
    list.push(item);
    groups.set(item.itemDate, list);
  }
  return Array.from(groups.entries());
}

function formatDateHeading(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}
