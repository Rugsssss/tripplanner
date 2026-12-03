import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarPlus, Plus, Trash2 } from "lucide-react";

import MainLayout from "@/layouts/main-layout";
import TripCarousel from "@/components/TripCarousel/trip-carousel";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { deleteTrip } from "@/api/trips.api";
import { useTrips } from "@/hooks/useTrips";
import type { Trip } from "@/types/trip";

import MyTripsTour from "@/components/Tutorial/MyTripsTour";

type TripFilter = "all" | "live" | "upcoming" | "past";

const FILTERS: TripFilter[] = ["all", "live", "upcoming", "past"];

export default function MyTrips() {
  const { trips, loading, error, refetch } = useTrips();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<TripFilter>("all");
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const groupedTrips = useMemo(() => {
    const today = startOfToday();
    const live: Trip[] = [];
    const upcoming: Trip[] = [];
    const past: Trip[] = [];

    for (const trip of trips) {
      const startDate = parseDate(trip.startDate);
      const endDate = parseDate(trip.endDate);

      if (!startDate || !endDate) {
        upcoming.push(trip);
      } else if (startDate > today) {
        upcoming.push(trip);
      } else if (endDate < today) {
        past.push(trip);
      } else {
        live.push(trip);
      }
    }

    return { live, upcoming, past };
  }, [trips]);

  const counts = {
    all: trips.length,
    live: groupedTrips.live.length,
    upcoming: groupedTrips.upcoming.length,
    past: groupedTrips.past.length,
  };

  async function handleDelete() {
    if (!tripToDelete) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteTrip(tripToDelete.id);
      setTripToDelete(null);
      refetch();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete this trip."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <MainLayout>
      <MyTripsTour />
      <div className="w-full">
        <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
              Your travel plans
            </p>

            <h1 className="text-4xl font-semibold tracking-tight text-brand-deep sm:text-5xl 2xl:text-6xl">
              My Trips
            </h1>

            <p className="mt-2 max-w-xl text-base text-brand-ink">
              Everything you&apos;re planning, joining and looking forward to.
            </p>
          </div>

          <Button
            data-tour="new-trip"
            onClick={() => navigate("/create-trip")}
            className="h-14 w-fit shrink-0 rounded-full bg-brand-yellow px-8 text-base font-semibold text-brand-deep shadow-sm hover:bg-brand-yellow/90"
          >
            <Plus className="size-5" />
            New trip
          </Button>
        </section>

        <section className="mt-9 w-full"   data-tour="trip-filters">
          <div className="relative grid w-full grid-cols-4 gap-1 rounded-2xl border border-brand-teal/15 bg-brand-white/45 p-1.5">
            <span
              aria-hidden
              className="absolute inset-y-1.5 left-1.5 rounded-xl bg-brand-teal shadow-sm transition-transform duration-300 ease-out-expo"
              style={{
                width: `calc((100% - 0.75rem - 3 * 0.25rem) / 4)`,
                transform: `translateX(calc(${FILTERS.indexOf(filter)} * (100% + 0.25rem)))`,
              }}
      />
            <FilterButton
              label="All"
              count={counts.all}
              active={filter === "all"}
              onClick={() => setFilter("all")}
            />
            <FilterButton
              label="Live"
              count={counts.live}
              active={filter === "live"}
              onClick={() => setFilter("live")}
            />
            <FilterButton
              label="Upcoming"
              count={counts.upcoming}
              active={filter === "upcoming"}
              onClick={() => setFilter("upcoming")}
            />
            <FilterButton
              label="Past"
              count={counts.past}
              active={filter === "past"}
              onClick={() => setFilter("past")}
            />
          </div>
        </section>

        <section key={filter} className="fade-swap mt-10"   data-tour="trips-content">
          {loading ? (
            <LoadingGrid />
          ) : error ? (
            <div className="rounded-3xl bg-brand-white/45 px-6 py-14 text-center text-brand-danger">
              {error}
            </div>
          ) : trips.length === 0 ? (
            <EmptyTrips onCreate={() => navigate("/create-trip")} />
          ) : filter === "all" ? (
            <div className="space-y-12">
              {groupedTrips.live.length > 0 && (
                <TripSection
                  title="Live now"
                  description="Trips happening right now"
                  trips={groupedTrips.live}
                  status="Live"
                  onDelete={setTripToDelete}
                />
              )}

              {groupedTrips.upcoming.length > 0 && (
                <TripSection
                  title="Upcoming"
                  description="Your next adventures"
                  trips={groupedTrips.upcoming}
                  status="Upcoming"
                  onDelete={setTripToDelete}
                />
              )}

              {groupedTrips.past.length > 0 && (
                <TripSection
                  title="Past trips"
                  description="Places you've already explored"
                  trips={groupedTrips.past}
                  status="Past"
                  onDelete={setTripToDelete}
                />
              )}
            </div>
          ) : (
            <FilteredTrips
              filter={filter}
              trips={groupedTrips[filter]}
              onDelete={setTripToDelete}
            />
          )}
        </section>
      </div>

      <AlertDialog
        open={tripToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setTripToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <AlertDialogContent className="border-0 bg-brand-white text-brand-deep">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-brand-coral/10 text-brand-danger">
              <Trash2 className="size-5" />
            </AlertDialogMedia>

            <AlertDialogTitle>Delete this trip?</AlertDialogTitle>

            <AlertDialogDescription className="text-brand-ink">
              {tripToDelete
                ? `“${tripToDelete.name}” and its itinerary, availability and expenses will be permanently removed.`
                : "This trip will be permanently removed."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteError && (
            <p className="rounded-xl bg-brand-coral/10 px-3 py-2 text-sm text-brand-danger">
              {deleteError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-brand-danger text-white hover:bg-brand-danger/90"
            >
              {deleting ? "Deleting…" : "Delete trip"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}

interface FilterButtonProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function FilterButton({ label, count, active, onClick }: FilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "relative flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-brand-white transition-colors duration-300"
          : "relative flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-brand-ink transition-colors duration-300 hover:bg-brand-white/60"
      }
    >
      {label}
      <span
        className={
          active
            ? "rounded-full bg-brand-yellow transition-colors px-2 py-0.5 text-xs text-brand-deep"
            : "rounded-full bg-brand-teal/10 px-2 py-0.5 text-xs text-brand-teal"
        }
      >
        {count}
      </span>
    </button>
  );
}

function TripSection({
  title,
  description,
  trips,
  status,
  onDelete,
}: {
  title: string;
  description: string;
  trips: Trip[];
  status: string;
  onDelete: (trip: Trip) => void;
}) {
  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1 text-sm text-brand-ink">{description}</p>
      </div>

      <TripGrid
        trips={trips}
        status={status}
        onDelete={onDelete}
      />
    </div>
  );
}

function FilteredTrips({
  filter,
  trips,
  onDelete,
}: {
  filter: Exclude<TripFilter, "all">;
  trips: Trip[];
  onDelete: (trip: Trip) => void;
}) {
  const labels = {
    live: {
      title: "Live now",
      description: "Trips happening right now",
      status: "Live",
    },
    upcoming: {
      title: "Upcoming",
      description: "Your next adventures",
      status: "Upcoming",
    },
    past: {
      title: "Past trips",
      description: "Places you've already explored",
      status: "Past",
    },
  };

  const section = labels[filter];

  if (trips.length === 0) {
    return (
      <div className="rounded-3xl border border-brand-teal/15 bg-brand-white/35 px-6 py-16 text-center">
        <p className="text-lg font-semibold text-brand-deep">
          No {section.title.toLowerCase()}.
        </p>
        <p className="mt-1 text-sm text-brand-ink">
          Your trips will appear here when they match this status.
        </p>
      </div>
    );
  }

  return (
    <TripSection
      title={section.title}
      description={section.description}
      trips={trips}
      status={section.status}
      onDelete={onDelete}
    />
  );
}

function TripGrid({
  trips,
  status,
  onDelete,
}: {
  trips: Trip[];
  status: string;
  onDelete: (trip: Trip) => void;
}) {
  return (
    <TripCarousel
      trips={trips}
      status={status}
      dateLabel={(trip) => formatDateRange(trip.startDate, trip.endDate)}
      onDelete={onDelete}
    />
  );
}

function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl bg-brand-teal/20">
          <div className="aspect-[16/9] animate-pulse bg-brand-teal/20" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-brand-teal/20" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-brand-teal/15" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyTrips({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-3xl border border-brand-teal/15 bg-brand-white/35 px-6 text-center" data-tour="empty-trips">
      <div className="grid size-14 place-items-center rounded-2xl bg-brand-teal text-brand-white">
        <CalendarPlus className="size-6" />
      </div>

      <h2 className="mt-5 text-2xl font-semibold text-brand-deep">
        No trips yet
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-brand-ink">
        Create your first trip and start building the plan with your group.
      </p>

      <Button
        onClick={onCreate}
        className="mt-6 h-11 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
      >
        <Plus className="size-4" />
        Create a trip
      </Button>
    </div>
  );
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function parseDate(value: string | null | undefined) {
  if (!value) return null;
  return new Date(`${value}T00:00:00`);
}

function formatDateRange(start: string | null | undefined, end: string | null | undefined) {
  const startDate = parseDate(start);
  const endDate = parseDate(end);

  if (!startDate || !endDate) return "Dates not set";

  const sameMonth =
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getFullYear() === endDate.getFullYear();

  if (sameMonth) {
    return `${startDate.getDate()}–${endDate.getDate()} ${endDate.toLocaleDateString(
      "en-AU",
      {
        month: "short",
        year: "numeric",
      }
    )}`;
  }

  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
