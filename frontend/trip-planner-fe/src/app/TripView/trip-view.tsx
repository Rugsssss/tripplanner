import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useParams } from "react-router-dom";
import { Globe2, Megaphone, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import MainLayout from "@/layouts/main-layout";
import TripHeader from "@/components/TripHeader/trip-header";
import TripTabs from "@/components/TripTabs/trip-tabs";
import TripStats from "@/components/TripStats/trip-stats";
import TripNextUp from "@/components/TripNext/trip-next";
import Itinerary from "@/components/Itinerary/itinerary";
import AvailabilityCalendar from "@/components/AvailabilityCalendar/availability-calendar";
import TripMap from "@/components/TripMap/trip-map";
import TripMapPreview from "@/components/TripMapPreview/trip-map-preview";
import TripMembers from "@/components/TripMembers/trip-members";
import TripCopyDialog from "@/components/TripCopyDialog/trip-copy-dialog";
import EditTripDialog from "@/components/EditTripDialog/edit-trip-dialog";
import AddActivityForm from "@/components/AddActivity/add-activity-form";
import Expenses from "@/components/Expenses/expenses";
import TripBudget from "@/components/TripBudget/trip-budget";
import AnnouncementComments from "@/components/AnnouncementComments/announcement-comments";
import { Button } from "@/components/ui/button";
import { useTrip } from "@/hooks/useTrip";
import { useTripItems } from "@/hooks/useTripItems";
import {
  createTripAnnouncement,
  deleteTripAnnouncement,
  updateTripAnnouncement,
} from "@/api/tripAnnouncements.api";
import { useTripAnnouncements } from "@/hooks/useTripAnnouncements";
import type { TripAnnouncement } from "@/types/tripAnnouncement";
import { useTripMembers } from "@/hooks/useTripMembers";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type { TripPageState } from "@/utils/open-trip";
import WeatherCard from "@/components/WeatherCard/weatherCard";
import BookingLinks from "@/components/BookingLinks/booking-links";
import { useGeocodedPlaces } from "@/hooks/useGeocodedPlaces";
import { usePackingSuggestions } from "@/hooks/usePackingSuggestions";
import TripViewTour from "@/components/Tutorial/TripViewTour";
import ExpensesTour from "@/components/Tutorial/ExpensesTour";
import ItineraryTour from "@/components/Tutorial/ItineraryTour";
import AvailabilityCalendarTour from "@/components/Tutorial/AvailabilityCalendarTour";
import AnnouncementsTour from "@/components/Tutorial/AnnouncementsTour";
import AiPlanner from "@/components/AiPlanner/ai-planner";
import { toast } from "@/components/ui/toast";
import type { TripItem } from "@/types/tripItem";

export default function TripView() {
  const { id } = useParams();
  const preview = useLocation().state as TripPageState | null;
  const { trip, setTrip, loading } = useTrip(id!);
  const {
    items,
    loading: itemsLoading,
    refetch: refetchItems,
  } = useTripItems(id!);
  const {
    announcements,
    loading: announcementsLoading,
    error: announcementsError,
    refetch: refetchAnnouncements,
  } = useTripAnnouncements(id!);
  const { results } = useGeocodedPlaces(
    trip?.destination
      ? [
          {
            key: "destination",
            queries: [trip.destination],
          },
        ]
      : [],
  );

  const destinationCoords = results.destination;

  const { data: weather } =
    usePackingSuggestions(
      destinationCoords?.lat,
      destinationCoords?.lng,
    );

  const isMember = Boolean(trip?.viewerRole);
  const isOwner = trip?.viewerRole === "OWNER";
  // past trips are read-only, even for members
  const canEdit = isMember && !trip?.ended;
  const isAdminTemplate = Boolean(trip?.template && trip?.viewerRole);
  const { members, loading: membersLoading } = useTripMembers(id!, isMember);
  const { user } = useCurrentUser();

  // The create-trip wizard can open a new trip straight on the AI Planner.
  const [activeTab, setActiveTab] = useState(preview?.tab ?? "Overview");
  const [overviewAddOpen, setOverviewAddOpen] = useState(false);

  // Activities the AI planner just added: highlighted when the itinerary is
  // next shown, then cleared once the highlight animation (2.2s) has played.
  const [recentlyAdded, setRecentlyAdded] = useState<ReadonlySet<number>>(new Set());
  useEffect(() => {
    if (activeTab !== "Itinerary" || recentlyAdded.size === 0) return;
    const timer = window.setTimeout(() => setRecentlyAdded(new Set()), 2600);
    return () => window.clearTimeout(timer);
  }, [activeTab, recentlyAdded]);

  function handleAiItemsAdded(created: TripItem[]) {
    refetchItems();
    setRecentlyAdded((current) => new Set([...current, ...created.map((item) => item.id)]));
    toast.add({
      title: "Added to your itinerary",
      description: `${created.length} ${created.length === 1 ? "activity" : "activities"} added.`,
      type: "success",
      actionProps: {
        children: "View itinerary",
        onClick: () => setActiveTab("Itinerary"),
      },
    });
  }
  const [budgetRefreshKey, setBudgetRefreshKey] = useState(0);
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementContent, setAnnouncementContent] = useState("");
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<number | null>(null);
  const [announcementSubmitting, setAnnouncementSubmitting] = useState(false);
  const [announcementActionError, setAnnouncementActionError] = useState<string | null>(null);

  function startEditingAnnouncement(announcement: TripAnnouncement) {
    setAnnouncementTitle(announcement.title);
    setAnnouncementContent(announcement.content);
    setEditingAnnouncementId(announcement.id);
    setAnnouncementActionError(null);
  }

  function resetAnnouncementForm() {
    setAnnouncementTitle("");
    setAnnouncementContent("");
    setEditingAnnouncementId(null);
    setAnnouncementActionError(null);
  }

  async function submitAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = announcementTitle.trim();
    const content = announcementContent.trim();

    if (!title || !content) {
      setAnnouncementActionError("Title and content are required.");
      return;
    }

    setAnnouncementSubmitting(true);
    setAnnouncementActionError(null);

    try {
      const request = { title, content };
      if (editingAnnouncementId === null) {
        await createTripAnnouncement(id!, request);
      } else {
        await updateTripAnnouncement(id!, editingAnnouncementId, request);
      }
      resetAnnouncementForm();
      refetchAnnouncements();
    } catch {
      setAnnouncementActionError(
        "Could not save the announcement. Please try again.",
      );
    } finally {
      setAnnouncementSubmitting(false);
    }
  }

  async function removeAnnouncement(announcementId: number) {
    if (!window.confirm("Delete this announcement?")) {
      return;
    }

    setAnnouncementActionError(null);
    try {
      await deleteTripAnnouncement(id!, announcementId);
      if (editingAnnouncementId === announcementId) {
        resetAnnouncementForm();
      }
      refetchAnnouncements();
    } catch {
      setAnnouncementActionError(
        "Could not delete the announcement. Please try again.",
      );
    }
  }

  if (loading) {
    // Same tree shape as the loaded page, so the header (and its photo's
    // zoom) carries straight on once the trip arrives.
    return (
      <MainLayout>
        <div className="mx-auto w-full max-w-[1650px]">
          {preview?.name ? (
            <div>
              <TripHeader
                title={preview.name}
                subtitle={preview.destination ?? ""}
                heroImage={preview.heroImage}
              />
            </div>
          ) : (
            <div className="rounded-3xl bg-brand-white/40 p-10 text-brand-ink">
              Loading trip…
            </div>
          )}
        </div>
      </MainLayout>
    );
  }

  if (!trip) {
    return (
      <MainLayout>
        <div className="rounded-3xl bg-brand-white/40 p-10 text-brand-deep">
          Trip not found.
        </div>
      </MainLayout>
    );
  }

  const tripDays =
    trip.startDate && trip.endDate
      ? Math.ceil(
          (new Date(trip.endDate).getTime() - new Date(trip.startDate).getTime()) /
            86400000
        ) + 1
      : 0;

  const plannedCost = items.reduce(
    (total, item) => total + Number(item.estimatedCost ?? 0),
    0
  );

  return (
    <MainLayout>
      {isMember && <TripViewTour />}
      {isMember && activeTab === "Itinerary" && (
        <ItineraryTour />
      )}

      {isMember && activeTab === "Calendar" && (
        <AvailabilityCalendarTour />
      )}

      {isMember && activeTab === "Expenses" && (
        <ExpensesTour />
      )}
      {canEdit && activeTab === "Announcements" && (
        <AnnouncementsTour />
      )}
      <div className="mx-auto w-full max-w-[1650px]" data-tour="trip-header">
        <TripHeader
          title={trip.name}
          subtitle={trip.destination}
          description={trip.description ?? undefined}
          startDate={trip.startDate}
          endDate={trip.endDate}
          imageUrl={trip.coverImageUrl}
          heroImage={preview?.heroImage}
          backTo={isAdminTemplate ? "/admin" : isMember ? "/my-trips" : "/home"}
          backLabel={isAdminTemplate ? "Admin studio" : isMember ? "My trips" : "Discover trips"}
        />

        <div data-tour="trip-tabs">
          <TripTabs
            active={activeTab}
            onChange={setActiveTab}
            readOnly={!isMember}
            showAi={canEdit}
          /> 
        </div>

        <div key={activeTab} className="fade-swap">

        {activeTab === "Overview" && (
          <>
            <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
                  {isMember ? "Trip dashboard" : "Public trip"}
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-brand-deep sm:text-3xl">
                  {isMember ? "Everything at a glance" : "Preview the plan"}
                </h2>
              </div>

              {canEdit ? (
                <div className="flex flex-wrap items-center gap-3">
                  {isOwner && (
                    <EditTripDialog
                      trip={trip}
                      onUpdated={(updated) => {
                        setTrip(updated);
                        refetchItems();
                      }}
                    />
                  )}
                  <Button
                    data-tour="add-activity"
                    onClick={() => setOverviewAddOpen((current) => !current)}
                    className="h-12 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep shadow-sm hover:bg-brand-yellow/180"
                  >
                    <Plus className="size-4" />
                    {overviewAddOpen ? "Close" : "Add activity"}
                  </Button>
                </div>
              ) : isMember ? (
                <p className="rounded-full bg-brand-white/60 px-4 py-2 text-sm font-semibold text-brand-teal">
                  This trip has ended · View only
                </p>
              ) : (
                <TripCopyDialog trip={trip} />
              )}
            </div>

            {canEdit && overviewAddOpen && (
              <div className="mt-5">
                <AddActivityForm
                  tripId={id!}
                  destination={trip.destination}
                  tripStartDate={trip.startDate}
                  tripEndDate={trip.endDate}
                  onSuccess={() => {
                    setOverviewAddOpen(false);
                    refetchItems();
                  }}
                  onCancel={() => setOverviewAddOpen(false)}
                />
              </div>
            )}

            <div data-tour="trip-stats">
              <TripStats
                travellers={isMember ? (membersLoading ? 0 : members.length) : undefined}
                days={tripDays}
                activities={itemsLoading ? 0 : items.length}
                plannedCost={plannedCost}
              />
            </div>

            {weather && (
              <WeatherCard
                temperature={weather.temperature}
                suggestedItems={weather.suggestedItems}
                  alerts={weather.alerts}
              />
            )}

            {/* Nothing left to book once the trip is over. */}
            {!trip.ended && (
              <BookingLinks tripId={id!} destination={trip.destination} />
            )}

            <div data-tour="trip-next-up">
              <TripNextUp items={items} />
            </div>

            <div className={`mt-9 grid grid-cols-1 gap-6 ${isMember ? "xl:grid-cols-[1.3fr_0.7fr]" : "xl:grid-cols-[1.35fr_0.65fr]"}`} data-tour="trip-map">
              <TripMapPreview
                tripId={id!}
                destination={trip.destination}
                onOpenMap={() => setActiveTab("Map")}
                showMembers={isMember}
              />

              {isMember ? (
                <div data-tour="trip-members">
                  <TripMembers tripId={id!} readOnly={trip.ended} />
                </div>
              ) : (
                <aside className="rounded-3xl bg-brand-teal p-6 text-brand-white shadow-sm">
                  <div className="grid size-11 place-items-center rounded-2xl bg-brand-yellow text-brand-deep">
                    <Sparkles className="size-5" />
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-yellow">
                    Reusable itinerary
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold">Make this trip your own</h3>
                  <p className="mt-3 text-sm leading-6 text-brand-mint">
                    Copy the itinerary into a new private trip. Your dates will shift automatically and the original travellers and expenses stay private.
                  </p>
                  <div className="mt-5 flex items-center gap-2 text-sm text-brand-mint">
                    <Globe2 className="size-4" />
                    Public template · {trip.copyCount} {trip.copyCount === 1 ? "copy" : "copies"}
                  </div>
                  <TripCopyDialog trip={trip} buttonClassName="mt-6 w-full" />
                </aside>
              )}
            </div>
          </>
        )}

        {activeTab === "Itinerary" && (
          <Itinerary
            tripId={id!}
            destination={trip.destination}
            tripStartDate={trip.startDate}
            tripEndDate={trip.endDate}
            readOnly={!isMember}
            ended={trip.ended}
            highlightIds={recentlyAdded}
          />
        )}

        {activeTab === "Announcements" && (
          <section className="mt-8">
            <div className="mb-6" data-tour="announcement-intro">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
                Trip updates
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-brand-deep sm:text-3xl">
                Announcements
              </h2>
              <p className="mt-2 text-sm text-brand-ink/75">
                Keep everyone up to date with important trip information.
              </p>
            </div>

            {canEdit && (
              <form
                onSubmit={submitAnnouncement}
                data-tour="announcement-form"
                className="mb-6 rounded-3xl border border-brand-teal/15 bg-brand-white/70 p-5 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-brand-deep">
                  {editingAnnouncementId === null
                    ? "Post an announcement"
                    : "Edit announcement"}
                </h3>
                <label className="mt-4 block text-sm font-medium text-brand-ink">
                  Title
                  <input
                    value={announcementTitle}
                    onChange={(event) => setAnnouncementTitle(event.target.value)}
                    maxLength={255}
                    required
                    className="mt-1 block w-full rounded-xl border border-brand-teal/20 bg-white px-3 py-2 text-sm outline-none focus:border-brand-teal"
                  />
                </label>
                <label className="mt-4 block text-sm font-medium text-brand-ink">
                  Content
                  <textarea
                    value={announcementContent}
                    onChange={(event) => setAnnouncementContent(event.target.value)}
                    maxLength={5000}
                    required
                    rows={4}
                    className="mt-1 block w-full resize-y rounded-xl border border-brand-teal/20 bg-white px-3 py-2 text-sm outline-none focus:border-brand-teal"
                  />
                </label>
                {announcementActionError && (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    {announcementActionError}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    disabled={announcementSubmitting}
                    className="rounded-full bg-brand-teal px-5 text-white hover:bg-brand-teal-hover"
                  >
                    {announcementSubmitting
                      ? "Saving…"
                      : editingAnnouncementId === null
                        ? "Post announcement"
                        : "Save changes"}
                  </Button>
                  {editingAnnouncementId !== null && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetAnnouncementForm}
                      disabled={announcementSubmitting}
                      className="rounded-full"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            )}

            {announcementsError && (
              <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                {announcementsError}
              </p>
            )}
            {announcementActionError && !canEdit && (
              <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                {announcementActionError}
              </p>
            )}
            <div data-tour="announcement-list">
              {announcementsLoading ? (
                <p className="rounded-2xl bg-brand-white/60 p-5 text-sm text-brand-ink/75">
                  Loading announcements…
                </p>
              ) : announcements.length > 0 ? (
                <div className="space-y-4">
                  {announcements.map((announcement) => (
                    <article
                      key={announcement.id}
                      className="rounded-3xl border border-brand-teal/15 bg-brand-white/70 p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex min-w-0 gap-3">
                          <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-yellow/40 text-brand-teal">
                            <Megaphone className="size-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-semibold text-brand-deep">
                              {announcement.title}
                            </h3>
                            <time
                              dateTime={announcement.createdAt}
                              className="mt-1 block text-xs text-brand-ink/60"
                            >
                              {new Date(announcement.createdAt).toLocaleString()}
                            </time>
                          </div>
                        </div>
                        {canEdit && announcement.createdById === user?.id && (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => startEditingAnnouncement(announcement)}
                              aria-label={`Edit ${announcement.title}`}
                            >
                              <Pencil className="size-4" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeAnnouncement(announcement.id)}
                              aria-label={`Delete ${announcement.title}`}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </Button>
                          </div>
                        )}
                      </div>
                      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-brand-ink/85">
                        {announcement.content}
                      </p>
                      <AnnouncementComments
                        tripId={id!}
                        announcementId={announcement.id}
                        canReply={canEdit}
                      />
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-brand-teal/25 bg-brand-white/40 p-8 text-center">
                  <Megaphone className="mx-auto size-8 text-brand-teal/60" />
                  <p className="mt-3 font-semibold text-brand-deep">
                    No announcements yet
                  </p>
                  <p className="mt-1 text-sm text-brand-ink/70">
                    {canEdit
                      ? "Post an update to share important details with your trip members."
                      : "Trip updates will appear here."}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {isMember && activeTab === "Calendar" && (
          <AvailabilityCalendar
            tripId={id!}
            tripStartDate={trip.startDate}
            tripEndDate={trip.endDate}
            readOnly={trip.ended}
          />
        )}

        {activeTab === "Map" && (
          <TripMap
            tripId={id!}
            destination={trip.destination}
            showMembers={isMember}
          />
        )}

        {isMember && activeTab === "Expenses" && (
          <>
            <TripBudget
              tripId={id!}
              isOwner={isOwner && !trip.ended}
              refreshKey={budgetRefreshKey}
            />
            <Expenses
              tripId={id!}
              tripDestination={trip.destination}
              tripStartDate={trip.startDate}
              tripEndDate={trip.endDate}
              readOnly={trip.ended}
              onChange={() => setBudgetRefreshKey((key) => key + 1)}
            />
          </>
        )}

        {canEdit && activeTab === "AI Planner" && (
          <AiPlanner
            trip={trip}
            memberCount={members.length}
            onItemsAdded={handleAiItemsAdded}
          />
        )}
        </div>
      </div>
    </MainLayout>
  );
}
