import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Check, LockKeyhole, MapPinned, Sparkles, Users } from "lucide-react";

import MainLayout from "@/layouts/main-layout";
import BasicsStep from "./steps/basics-step";
import AiTripCreate from "@/components/AiPlanner/ai-trip-create";
import InviteStep from "./steps/invite-step";
import PrivacyStep from "./steps/privacy-step";

import { emptyBasics, type TripBasics } from "./types";

import { createTrip } from "@/api/trips.api";
import { inviteToTrip } from "@/api/invitations.api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { ApiError } from "@/api/http";
import { getAiStatus } from "@/api/ai.api";
import type { TripPageState } from "@/utils/open-trip";

import type { TripVisibility } from "@/types/trip";
import type { UserSummary } from "@/types/user";
import CreateTripTour from "@/components/Tutorial/CreateTripTour";
import InviteTripTour from "@/components/Tutorial/InviteTripTour";
import PrivacyTripTour from "@/components/Tutorial/PrivacyTripTour";

type Step = 1 | 2 | 3;

const STEP_META: Record<
  Step,
  {
    title: string;
    subtitle: string;
  }
> = {
  1: {
    title: "Where are we going?",
    subtitle: "Start with the essentials. You can refine the details later.",
  },
  2: {
    title: "Who's coming?",
    subtitle: "Invite your travel crew now, or come back to it later.",
  },
  3: {
    title: "Who can see this trip?",
    subtitle: "Choose how visible your trip should be.",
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
    label: "Invite people",
    icon: Users,
  },
  {
    number: 3,
    label: "Visibility",
    icon: LockKeyhole,
  },
] as const;

export default function CreateTrip() {
  const navigate = useNavigate();

  const { isAuthenticated } = useCurrentUser();

  const [step, setStep] = useState<Step>(1);

  const [basics, setBasics] = useState<TripBasics>(emptyBasics);

  const [invitees, setInvitees] = useState<UserSummary[]>([]);

  const [visibility, setVisibility] = useState<TripVisibility>("PRIVATE");

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Offer to open the new trip on the AI Planner, if the server has AI set up.
  const [aiEnabled, setAiEnabled] = useState(false);
  const [planWithAi, setPlanWithAi] = useState(false);

  useEffect(() => {
    let live = true;
    getAiStatus()
      .then((status) => live && setAiEnabled(status.enabled))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const patchBasics = (patch: Partial<TripBasics>) => {
    setBasics((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const toggleInvitee = (user: UserSummary) => {
    setInvitees((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user],
    );
  };

  function goBack() {
    if (step === 1) {
      navigate("/my-trips");
      return;
    }

    setStep((current) => (current - 1) as Step);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      const trip = await createTrip({
        name: basics.name.trim(),
        destination: basics.destination.trim(),
        startDate: basics.startDate || undefined,
        endDate: basics.endDate || undefined,
        visibility,
        description: basics.description?.trim() || undefined,
      });

      if (isAuthenticated && invitees.length > 0) {
        await Promise.allSettled(
          invitees.map((user) => inviteToTrip(trip.id, user.id)),
        );
      }

      const state: TripPageState | undefined =
        aiEnabled && planWithAi ? { tab: "AI Planner" } : undefined;
      navigate(`/trip/${trip.id}`, { state });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Something went wrong creating your trip. Please try again.";

      setError(message);
      setSubmitting(false);
    }
  }

  const meta = STEP_META[step];

  return (
    <>
      <MainLayout>
        {step === 1 && <CreateTripTour />}
        {step === 2 && <InviteTripTour />}
        {step === 3 && <PrivacyTripTour />}
        <div
          className="
            mx-auto
            w-full
            max-w-[1320px]
            min-h-dvh
          "
        >
          {/* Mobile progress */}
          <div className="mb-6 lg:hidden">
            <div
              className="
                flex
                items-center
                justify-between
                gap-2
              "
            >
              {STEPS.map((item) => {
                const complete = step > item.number;

                const active = step === item.number;

                return (
                  <div
                    key={item.number}
                    className="
                      flex
                      flex-1
                      items-center
                      gap-2
                    "
                  >
                    <div
                      className={
                        complete || active
                          ? `
                            grid
                            size-9
                            shrink-0
                            place-items-center
                            rounded-full
                            bg-brand-teal
                            text-brand-white
                          `
                          : `
                            grid
                            size-9
                            shrink-0
                            place-items-center
                            rounded-full
                            bg-brand-white/60
                            text-brand-teal
                          `
                      }
                    >
                      {complete ? <Check className="size-4" /> : item.number}
                    </div>

                    {item.number < 3 && (
                      <div
                        className={
                          step > item.number
                            ? `
                              h-1
                              flex-1
                              rounded-full
                              bg-brand-teal
                            `
                            : `
                              h-1
                              flex-1
                              rounded-full
                              bg-brand-teal/15
                            `
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="
              grid
              overflow-hidden
              rounded-[2rem]
              shadow-xl
              lg:min-h-[650px]
              lg:grid-cols-[0.8fr_1.2fr]
            "
          >
            {/* LEFT PANEL */}
            <aside
              data-tour="create-trip-sidebar"
              className="
                hidden
                bg-brand-teal
                p-10
                text-brand-white
                lg:flex
                lg:flex-col
                lg:justify-between
                xl:p-12
              "
            >
              <div>
                <div
                  className="
                    inline-flex
                    items-center
                    gap-2
                    rounded-full
                    bg-brand-yellow
                    px-4
                    py-2
                    text-sm
                    font-semibold
                    text-brand-deep
                  "
                >
                  <MapPinned className="size-4" />
                  Create a trip
                </div>

                <h1
                  className="
                    mt-7
                    max-w-md
                    text-4xl
                    font-semibold
                    leading-tight
                    tracking-tight
                    text-brand-white
                    xl:text-5xl
                  "
                >
                  Turn the group chat into an actual plan.
                </h1>

                <p
                  className="
                    mt-5
                    max-w-md
                    text-base
                    leading-7
                    text-brand-mint
                  "
                >
                  Set the basics, invite your people and get everyone planning
                  together.
                </p>
              </div>

              {/* Desktop stepper */}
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
                          ? `
                              flex
                              items-center
                              gap-4
                              rounded-2xl
                              bg-brand-mint
                              p-4
                              text-brand-deep
                            `
                          : `
                              flex
                              items-center
                              gap-4
                              rounded-2xl
                              p-4
                              text-brand-mint
                            `
                      }
                    >
                      <div
                        className={
                          active
                            ? `
                                grid
                                size-11
                                shrink-0
                                place-items-center
                                rounded-xl
                                bg-brand-yellow
                                text-brand-deep
                              `
                            : complete
                              ? `
                                  grid
                                  size-11
                                  shrink-0
                                  place-items-center
                                  rounded-xl
                                  bg-brand-yellow
                                  text-brand-deep
                                `
                              : `
                                  grid
                                  size-11
                                  shrink-0
                                  place-items-center
                                  rounded-xl
                                  border
                                  border-white/15
                                  bg-white/5
                                `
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

            {/* FORM PANEL */}
            <section
              className="
                bg-brand-white
                px-6
                py-8
                sm:px-10
                sm:py-10
                lg:px-12
                lg:py-12
                xl:px-16
              "
            >
              <div
                className="
                  mx-auto
                  flex
                  h-full
                  w-full
                  max-w-2xl
                  flex-col
                "
              >
                {/* Header */}
                <div>
                  <p
                    className="
                      text-sm
                      font-semibold
                      uppercase
                      tracking-[0.16em]
                      text-brand-teal
                    "
                  >
                    Step {step} of 3
                  </p>

                  <h2
                    className="
                      mt-3
                      text-3xl
                      font-semibold
                      tracking-tight
                      text-brand-deep
                      sm:text-4xl
                    "
                  >
                    {meta.title}
                  </h2>

                  <p
                    className="
                      mt-3
                      max-w-xl
                      text-base
                      leading-7
                      text-brand-ink
                    "
                  >
                    {meta.subtitle}
                  </p>
                </div>

                {/* Progress bar */}
                <div
                  data-tour="create-trip-progress"
                  className="
                    mt-7
                    h-1.5
                    w-full
                    overflow-hidden
                    rounded-full
                    bg-brand-mint/40
                  "
                >
                  <div
                    className="
                      h-full
                      rounded-full
                      bg-brand-yellow
                      w-full origin-left transition-transform
                      duration-300
                    "
                    style={{
                      transform: `scaleX(${step / 3})`,
                    }}
                  />
                </div>

                {/* Step content */}
                <div className="mt-9 flex-1">
                  {step === 1 ? (
                    <>
                      {aiEnabled && <AiTripCreate onApply={patchBasics} />}
                      <BasicsStep
                        value={basics}
                        onChange={patchBasics}
                        showDescription
                        onBack={goBack}
                        onNext={() => setStep(2)}
                      />
                    </>
                  ) : step === 2 ? (
                    <InviteStep
                      selected={invitees}
                      isAuthenticated={isAuthenticated}
                      onToggle={toggleInvitee}
                      onBack={goBack}
                      onSkip={() => {
                        setInvitees([]);
                        setStep(3);
                      }}
                      onNext={() => setStep(3)}
                    />
                  ) : (
                    <PrivacyStep
                      value={visibility}
                      onChange={setVisibility}
                      onBack={goBack}
                      onSubmit={handleSubmit}
                      submitting={submitting}
                      error={error}
                    >
                      {aiEnabled && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-brand-teal/15 bg-brand-mint/20 p-4">
                          <input
                            type="checkbox"
                            checked={planWithAi}
                            onChange={(event) => setPlanWithAi(event.target.checked)}
                            className="mt-1 size-4 accent-brand-teal"
                          />
                          <span>
                            <span className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
                              <Sparkles className="size-4 text-brand-teal" />
                              Help me plan it with AI
                            </span>
                            <span className="mt-0.5 block text-sm text-brand-ink">
                              Opens the AI Planner so you can draft an itinerary, find places to
                              eat and see, and estimate a budget.
                            </span>
                          </span>
                        </label>
                      )}
                    </PrivacyStep>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </MainLayout>
    </>
  );
}
