import type { ElementType } from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Globe2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import MainLayout from "@/layouts/main-layout";
import { Button } from "@/components/ui/button";
import { updateTripVisibility } from "@/api/trips.api";
import { useTrips } from "@/hooks/useTrips";
import type { Trip, TripVisibility } from "@/types/trip";

export default function Privacy() {
  const navigate = useNavigate();
  const { trips, loading, error, refetch } = useTrips();

  const [savingId, setSavingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const ownedTrips = trips.filter((trip) => trip.viewerRole === "OWNER");

  async function changeVisibility(trip: Trip, visibility: TripVisibility) {
    if (trip.visibility === visibility) return;

    setSavingId(trip.id);
    setMessage(null);

    try {
      await updateTripVisibility(trip.id, visibility);
      setMessage(
        `${trip.name} is now ${visibility === "PUBLIC" ? "public" : "private"}.`
      );
      refetch();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Could not update trip privacy."
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-6xl">
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="flex items-center gap-2 text-sm font-medium text-brand-teal"
        >
          <ArrowLeft className="size-4" />
          Back to profile
        </button>

        <section className="mt-7 overflow-hidden rounded-[2rem] bg-brand-teal p-7 text-brand-white shadow-lg sm:p-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                Privacy
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
                Choose who can discover your trips.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-brand-mint sm:text-base">
                Private trips stay with your group. Public trips can be
                discovered and used as inspiration by other TripPlanner users.
              </p>
            </div>

            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-yellow text-brand-deep">
              <ShieldCheck className="size-6" />
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <VisibilityInfo
            icon={LockKeyhole}
            title="Private"
            description="Only invited trip members can open the trip and its planning tools."
          />
          <VisibilityInfo
            icon={Globe2}
            title="Public"
            description="Other users can discover the itinerary and copy it into their own private trip."
          />
        </section>

        <section className="mt-10">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
              Your trips
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
              Trip visibility
            </h2>
            <p className="mt-2 text-sm text-brand-ink">
              Only trips you own can be changed here.
            </p>
          </div>

          {message && (
            <div className="mt-5 rounded-2xl bg-brand-white/60 px-4 py-3 text-sm text-brand-deep">
              {message}
            </div>
          )}

          {loading ? (
            <div className="mt-6 rounded-3xl bg-brand-white/50 p-8 text-brand-ink">
              Loading your trips…
            </div>
          ) : error ? (
            <div className="mt-6 rounded-3xl bg-brand-white/50 p-8 text-brand-danger">
              {error}
            </div>
          ) : ownedTrips.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-brand-teal/15 bg-brand-white/40 p-10 text-center">
              <p className="font-semibold text-brand-deep">No owned trips yet</p>
              <p className="mt-1 text-sm text-brand-ink">
                Create a trip first, then you can manage its visibility here.
              </p>
              <Button
                onClick={() => navigate("/create-trip")}
                className="mt-5 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                Create a trip
              </Button>
            </div>
          ) : (
            <div className="stagger mt-6 space-y-3">
              {ownedTrips.map((trip) => (
                <TripPrivacyRow
                  key={trip.id}
                  trip={trip}
                  saving={savingId === trip.id}
                  onChange={(visibility) => changeVisibility(trip, visibility)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
}

function VisibilityInfo({
  icon: Icon,
  title,
  description,
}: {
  icon: ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-3xl bg-brand-white p-6 shadow-sm">
      <div className="grid size-11 place-items-center rounded-2xl bg-brand-mint text-brand-deep">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-brand-deep">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-brand-ink">{description}</p>
    </div>
  );
}

function TripPrivacyRow({
  trip,
  saving,
  onChange,
}: {
  trip: Trip;
  saving: boolean;
  onChange: (visibility: TripVisibility) => void;
}) {
  return (
    <div className="flex flex-col gap-5 rounded-3xl bg-brand-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {trip.visibility === "PUBLIC" ? (
            <Globe2 className="size-4 text-brand-teal" />
          ) : (
            <LockKeyhole className="size-4 text-brand-teal" />
          )}
          <h3 className="truncate font-semibold text-brand-deep">
            {trip.name}
          </h3>
        </div>
        <p className="mt-1 text-sm text-brand-ink">{trip.destination}</p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-brand-mint/30 p-1">
        <button
          type="button"
          disabled={saving}
          onClick={() => onChange("PRIVATE")}
          className={
            trip.visibility === "PRIVATE"
              ? "flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-brand-white"
              : "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-brand-ink hover:bg-brand-white/60"
          }
        >
          <LockKeyhole className="size-4" />
          Private
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => onChange("PUBLIC")}
          className={
            trip.visibility === "PUBLIC"
              ? "flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-4 py-2.5 text-sm font-semibold text-brand-white"
              : "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-brand-ink hover:bg-brand-white/60"
          }
        >
          <Globe2 className="size-4" />
          {saving ? "Saving…" : "Public"}
        </button>
      </div>
    </div>
  );
}
