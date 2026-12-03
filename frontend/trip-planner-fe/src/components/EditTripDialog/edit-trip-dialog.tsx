import { useState } from "react";
import { Check, LockKeyhole, MapPinned, Pencil } from "lucide-react";

import BasicsStep from "@/app/CreateTripPage/steps/basics-step";
import PrivacyStep from "@/app/CreateTripPage/steps/privacy-step";
import { emptyBasics, type TripBasics } from "@/app/CreateTripPage/types";
import { updateTrip } from "@/api/trips.api";
import { ApiError } from "@/api/http";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Trip, TripVisibility } from "@/types/trip";

type Step = 1 | 2;

const STEP_META: Record<
  Step,
  {
    title: string;
    subtitle: string;
  }
> = {
  1: {
    title: "Update the basics",
    subtitle: "Change the destination, name, or dates for this trip.",
  },
  2: {
    title: "Who can see this trip?",
    subtitle: "Adjust how visible your trip should be.",
  },
};

const STEPS = [
  {
    number: 1,
    label: "Trip details",
    icon: MapPinned,
  },
  {
    number: 2,
    label: "Visibility",
    icon: LockKeyhole,
  },
] as const;

interface EditTripDialogProps {
  trip: Trip;
  onUpdated: (trip: Trip) => void;
}

function basicsFromTrip(trip: Trip): TripBasics {
  return {
    destination: trip.destination ?? "",
    name: trip.name ?? "",
    startDate: trip.startDate ?? "",
    endDate: trip.endDate ?? "",
  };
}

// Turn backend/network failures into friendly copy, mirroring the login and
// sign-up pages (map by status, fall back to a reassuring default).
function resolveUpdateError(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 400: {
        const message = err.message ?? "";
        if (/date/i.test(message)) {
          return "Please pick an end date that's on or after the start date.";
        }
        return "Some trip details look off. Please review them and try again.";
      }

      case 401:
        return "Your session has expired. Please log in again to edit this trip.";

      case 403:
        return "Only the trip owner can edit this trip.";

      case 404:
        return "We couldn't find this trip — it may have been deleted.";

      // e.g. the new dates would leave activities outside the trip
      case 409:
        return err.message;

      case 429:
        return "Too many attempts. Please wait a few minutes and try again.";

      default:
        return "Something went wrong updating your trip. Please try again.";
    }
  }

  return "We couldn't reach the server. Check your connection and try again.";
}

export default function EditTripDialog({
  trip,
  onUpdated,
}: EditTripDialogProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [basics, setBasics] = useState<TripBasics>(emptyBasics);
  const [visibility, setVisibility] = useState<TripVisibility>("PRIVATE");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patchBasics = (patch: Partial<TripBasics>) => {
    setBasics((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  function handleOpenChange(nextOpen: boolean) {
    if (submitting) return;

    // Start each edit from the trip's current details.
    if (nextOpen) {
      setStep(1);
      setBasics(basicsFromTrip(trip));
      setVisibility(trip.visibility ?? "PRIVATE");
      setError(null);
    }

    setOpen(nextOpen);
  }

  function goBack() {
    if (step === 1) {
      setOpen(false);
      return;
    }

    setStep(1);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      const updated = await updateTrip(trip.id, {
        name: basics.name.trim(),
        destination: basics.destination.trim(),
        startDate: basics.startDate,
        endDate: basics.endDate,
        visibility,
      });

      onUpdated(updated);
      setOpen(false);
    } catch (err) {
      setError(resolveUpdateError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const meta = STEP_META[step];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-brand-teal/20 bg-brand-white px-6 text-sm font-semibold text-brand-teal shadow-sm transition hover:border-brand-teal/40 hover:bg-brand-mint/15">
        <Pencil className="size-4" />
        Edit trip
      </DialogTrigger>

      <DialogContent
        showCloseButton={!submitting}
        className="max-h-[min(92vh,820px)] w-full overflow-hidden border-0 bg-transparent p-0 shadow-none ring-0 sm:max-w-[920px]"
      >
        <DialogTitle className="sr-only">Edit trip details</DialogTitle>

        <div className="grid max-h-[min(92vh,820px)] overflow-hidden rounded-[2rem] shadow-xl lg:grid-cols-[0.75fr_1.25fr]">
          <aside className="hidden bg-brand-teal p-8 text-brand-white lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-yellow px-4 py-2 text-sm font-semibold text-brand-deep">
                <Pencil className="size-4" />
                Edit trip
              </div>

              <h2 className="mt-6 max-w-sm text-3xl font-semibold leading-tight tracking-tight">
                Keep the plan in sync with reality.
              </h2>

              <p className="mt-4 max-w-sm text-sm leading-6 text-brand-mint">
                Update the destination, dates, or visibility. Changing the start
                date shifts itinerary activities to match.
              </p>
            </div>

            <div className="space-y-3">
              {STEPS.map((item) => {
                const Icon = item.icon;
                const complete = step > item.number;
                const active = step === item.number;

                return (
                  <div
                    key={item.number}
                    className={
                      active
                        ? "flex items-center gap-4 rounded-2xl bg-brand-mint p-4 text-brand-deep"
                        : "flex items-center gap-4 rounded-2xl p-4 text-brand-mint"
                    }
                  >
                    <div
                      className={
                        active || complete
                          ? "grid size-11 shrink-0 place-items-center rounded-xl bg-brand-yellow text-brand-deep"
                          : "grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5"
                      }
                    >
                      {complete ? (
                        <Check className="size-5" />
                      ) : (
                        <Icon className="size-5" />
                      )}
                    </div>

                    <div>
                      <p
                        className={
                          active
                            ? "text-xs font-semibold uppercase tracking-[0.14em] text-brand-teal"
                            : "text-xs font-semibold uppercase tracking-[0.14em] text-brand-mint/70"
                        }
                      >
                        Step {item.number}
                      </p>
                      <p className="mt-0.5 font-semibold">{item.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          <section className="overflow-y-auto bg-brand-white px-6 py-8 sm:px-10 sm:py-10">
            <div className="mx-auto flex w-full max-w-xl flex-col">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
                  Step {step} of 2
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-brand-deep">
                  {meta.title}
                </h2>
                <p className="mt-3 max-w-xl text-base leading-7 text-brand-ink">
                  {meta.subtitle}
                </p>
              </div>

              <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-brand-mint/40">
                <div
                  className="h-full w-full origin-left rounded-full bg-brand-yellow transition-transform duration-300"
                  style={{ transform: `scaleX(${step / 2})` }}
                />
              </div>

              <div className="mt-9">
                {step === 1 ? (
                  <BasicsStep
                    value={basics}
                    onChange={patchBasics}
                    onBack={goBack}
                    onNext={() => setStep(2)}
                  />
                ) : (
                  <PrivacyStep
                    value={visibility}
                    onChange={setVisibility}
                    onBack={goBack}
                    onSubmit={handleSubmit}
                    submitting={submitting}
                    error={error}
                    submitLabel="Save changes"
                    submittingLabel="Saving…"
                    infoText="Saving will update this trip for everyone in the group. Moving the start date also shifts itinerary activities."
                  />
                )}
              </div>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
