import { Search, Sparkles } from "lucide-react";
import MainLayout from "@/layouts/main-layout";
import TripCard from "@/components/TripCard/TripCard";
import FriendActivityCard from "@/components/FriendActivityCard/friend-activity-card";
import PublicTripCard from "@/components/PublicTripCard/public-trip-card";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useTrips } from "@/hooks/useTrips";
import { useFriendActivity } from "@/hooks/useFriendActivity";
import { usePublicTrips } from "@/hooks/usePublicTrips";
import { useState } from "react";
import type { Trip } from "@/types/trip";
import HomeTour from "@/components/Tutorial/HomeTour";

export default function Home() {
  const [search, setSearch] = useState("");
  const { user } = useCurrentUser();
  const { trips, loading: tripsLoading } = useTrips();
  const { activity, loading: activityLoading } = useFriendActivity();
  const { trips: publicTrips, loading: publicLoading } = usePublicTrips();

  const query = search.trim().toLowerCase();

  const currentTrips = trips
    .filter((trip) => getTripStatus(trip) !== "Past")
    .filter((trip) => matchesTrip(trip, query))
    .sort(sortTrips)
    .slice(0, 3);

  const friendTrips = activity
    .filter((item) =>
      [item.tripName, item.destination, item.ownerName]
        .join(" ")
        .toLowerCase()
        .includes(query)
    )
    .slice(0, 3);

  const discoverTrips = [...publicTrips]
    .filter((trip) => matchesTrip(trip, query))
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.copyCount - a.copyCount;
    })
    .slice(0, 6);

  const noMatches =
    query.length > 0 &&
    currentTrips.length === 0 &&
    friendTrips.length === 0 &&
    discoverTrips.length === 0;

  return (
    <>
      <MainLayout>
        <HomeTour />
        <div className="w-full min-h-dvh mx-auto max-w-[1320px] pb-20">
          <section className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,520px)] lg:items-end lg:gap-10">
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
                Your travel dashboard
              </p>
              <h1 className="text-4xl font-semibold tracking-tight text-brand-deep sm:text-5xl 2xl:text-6xl">
                {getGreeting()}, {firstName(user?.name)}
              </h1>
              <p className="mt-2 max-w-2xl text-base text-brand-ink 2xl:text-lg">
                Your trips, friends and new ideas in one place.
              </p>
            </div>

            <div className="relative w-full lg:justify-self-end" data-tour="search">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-teal/65" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search trips, destinations or friends..."
                className="h-12 w-full rounded-full border border-brand-teal/20 bg-brand-white pl-11 pr-5 text-sm text-brand-deep shadow-sm outline-none transition placeholder:text-brand-ink/55 focus:border-brand-teal/50 focus:ring-4 focus:ring-brand-yellow/25 2xl:h-14 2xl:text-base"
              />
            </div>
          </section>

          {noMatches ? (
            <div className="mt-10 rounded-3xl border border-brand-teal/15 bg-brand-white/45 px-6 py-14 text-center">
              <Search className="mx-auto size-7 text-brand-teal" />
              <h2 className="mt-4 text-xl font-semibold text-brand-deep">
                No matches for “{search}”
              </h2>
              <p className="mt-1 text-sm text-brand-ink">
                Try another trip, destination or person.
              </p>
            </div>
          ) : (
            <>
              <section className="mt-10 2xl:mt-12" data-tour="next-trips">
                <SectionHeading
                  title="Your next trips"
                  description="Live and upcoming trips you're part of"
                />

                {tripsLoading ? (
                  <LoadingGrid count={3} />
                ) : currentTrips.length === 0 ? (
                  <EmptySection text="You don't have any live or upcoming trips yet." />
                ) : (
                  <div className="stagger grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:gap-6">
                    {currentTrips.map((trip) => (
                      <TripCard
                        key={trip.id}
                        id={trip.id}
                        code={trip.destination.substring(0, 10).toUpperCase()}
                        title={trip.name}
                        destination={trip.destination}
                        imageUrl={trip.coverImageUrl}
                        dateLabel={formatDateRange(trip.startDate, trip.endDate)}
                        role={getTripStatus(trip)}
                        memberRole={trip.viewerRole}
                        visibility={trip.visibility}
                      />
                    ))}
                  </div>
                )}
              </section>

              <section className="mt-10 2xl:mt-12" data-tour="friends-planning">
                <SectionHeading
                  title="Friends are planning"
                  description="Visible trips from people you follow"
                />

                {activityLoading ? (
                  <LoadingGrid count={3} />
                ) : friendTrips.length === 0 ? (
                  <EmptySection text="Follow people on the Friends page to see what they're planning." />
                ) : (
                  <div className="stagger grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:gap-6">
                    {friendTrips.map((item) => (
                      <FriendActivityCard key={item.tripId} activity={item} />
                    ))}
                  </div>
                )}
              </section>

              <section className="mt-10 pb-8 2xl:mt-12" data-tour="discover-trips">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <SectionHeading
                    title="Discover public trips"
                    description="Preview an itinerary and copy it into your own private trip"
                  />

                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-teal px-4 py-2 text-xs font-semibold text-brand-white">
                    <Sparkles className="size-3.5 text-brand-yellow" />
                    Featured trips appear first
                  </span>
                </div>

                {publicLoading ? (
                  <LoadingGrid count={3} />
                ) : discoverTrips.length === 0 ? (
                  <EmptySection text="No public trips have been shared yet." />
                ) : (
                  <div className="stagger grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:gap-6">
                    {discoverTrips.map((trip) => (
                      <PublicTripCard key={trip.id} trip={trip} />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </MainLayout>
    </>  
);
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-semibold tracking-tight text-brand-deep sm:text-3xl">
        {title}
      </h2>
      <p className="mt-1 text-sm text-brand-ink">{description}</p>
    </div>
  );
}

function LoadingGrid({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl bg-brand-teal/15">
          <div className="aspect-[16/9] animate-pulse bg-brand-teal/15" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-brand-teal/15" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-brand-teal/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptySection({ text }: { text: string }) {
  return (
    <div className="rounded-3xl border border-brand-teal/15 bg-brand-white/40 px-6 py-10 text-sm text-brand-ink">
      {text}
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function firstName(name?: string) {
  return name?.trim().split(/\s+/)[0] || "traveller";
}

function getTripStatus(trip: Trip): "Live" | "Upcoming" | "Past" {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = trip.startDate ? new Date(`${trip.startDate}T00:00:00`) : null;
  const end = trip.endDate ? new Date(`${trip.endDate}T00:00:00`) : null;

  if (end && end < today) return "Past";
  if (start && start > today) return "Upcoming";
  return "Live";
}

function matchesTrip(trip: Trip, query: string) {
  if (!query) return true;
  return `${trip.name} ${trip.destination}`.toLowerCase().includes(query);
}

function sortTrips(a: Trip, b: Trip) {
  const aDate = a.startDate ? new Date(`${a.startDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  const bDate = b.startDate ? new Date(`${b.startDate}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  return aDate - bDate;
}

function formatDateRange(start?: string, end?: string) {
  if (!start || !end) return "Dates not set";

  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);

  const formatter = new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
  });

  return `${formatter.format(startDate)} – ${formatter.format(endDate)}`;
  
}
