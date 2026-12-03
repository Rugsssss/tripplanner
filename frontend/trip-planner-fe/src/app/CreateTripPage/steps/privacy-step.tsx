import {
  ArrowLeft,
  Check,
  Globe2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

import type { TripVisibility } from "@/types/trip";

interface PrivacyStepProps {
  value: TripVisibility;
  onChange: (value: TripVisibility) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error?: string | null;
  submitLabel?: string;
  submittingLabel?: string;
  infoText?: string;
  /** Extra options shown above the buttons (e.g. the create wizard's AI option). */
  children?: ReactNode;
}

const OPTIONS = [
  {
    value: "PRIVATE" as TripVisibility,
    title: "Private trip",
    description: "Only people you invite can access this trip.",
    icon: LockKeyhole,
    note: "Best for group planning",
  },
  {
    value: "PUBLIC" as TripVisibility,
    title: "Public trip",
    description: "Other travellers can discover your trip.",
    icon: Globe2,
    note: "Best for sharing inspiration",
  },
];

export default function PrivacyStep({
  value,
  onChange,
  onBack,
  onSubmit,
  submitting,
  error,
  submitLabel = "Create trip",
  submittingLabel = "Creating trip…",
  infoText = "You can change your trip settings later. Invitations are sent after the trip has been created.",
  children,
}: PrivacyStepProps) {
  return (
    <div className="space-y-7">
      <div
        className="
          grid
          grid-cols-1
          gap-4
          sm:grid-cols-2
        "
        role="radiogroup"
        aria-label="Trip visibility"
      >
        {OPTIONS.map((option) => {
          const active = value === option.value;

          const Icon = option.icon;

          return (
            <button
              data-tour={
                option.value === "PRIVATE"
                  ? "visibility-private"
                  : "visibility-public"
              }
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={
                active
                  ? `
                      relative
                      min-h-[220px]
                      rounded-3xl
                      border-2
                      border-brand-teal
                      bg-brand-mint/35
                      p-6
                      text-left
                      transition
                    `
                  : `
                      relative
                      min-h-[220px]
                      rounded-3xl
                      border
                      border-brand-teal/15
                      bg-brand-white
                      p-6
                      text-left
                      transition
                      hover:border-brand-teal/40
                      hover:bg-brand-mint/10
                    `
              }
            >
              <div
                className="
                    flex
                    items-start
                    justify-between
                    gap-4
                  "
              >
                <div
                  className={
                    active
                      ? `
                          grid
                          size-12
                          place-items-center
                          rounded-2xl
                          bg-brand-teal
                          text-brand-white
                        `
                      : `
                          grid
                          size-12
                          place-items-center
                          rounded-2xl
                          bg-brand-mint
                          text-brand-deep
                        `
                  }
                >
                  <Icon className="size-5" />
                </div>

                <div
                  className={
                    active
                      ? `
                          grid
                          size-7
                          place-items-center
                          rounded-full
                          bg-brand-yellow
                          text-brand-deep
                        `
                      : `
                          size-7
                          rounded-full
                          border
                          border-brand-teal/20
                        `
                  }
                >
                  {active && <Check className="size-4" />}
                </div>
              </div>

              <h3
                className="
                    mt-6
                    text-lg
                    font-semibold
                    text-brand-deep
                  "
              >
                {option.title}
              </h3>

              <p
                className="
                    mt-2
                    text-sm
                    leading-6
                    text-brand-ink
                  "
              >
                {option.description}
              </p>

              <p
                className="
                    mt-5
                    text-xs
                    font-semibold
                    uppercase
                    tracking-[0.1em]
                    text-brand-teal
                  "
              >
                {option.note}
              </p>
            </button>
          );
        })}
      </div>

      {/* Info */}
      <div
        data-tour="visibility-info"
        className="
          flex
          gap-3
          rounded-2xl
          bg-brand-mint/30
          p-4
        "
      >
        <ShieldCheck
          className="
            mt-0.5
            size-5
            shrink-0
            text-brand-teal
          "
        />

        <p
          className="
            text-sm
            leading-6
            text-brand-ink
          "
        >
          {infoText}
        </p>
      </div>

      {error && (
        <div
          className="
            rounded-2xl
            bg-brand-coral/10
            px-4
            py-3
            text-sm
            text-brand-danger
          "
        >
          {error}
        </div>
      )}

      {children}

      {/* Navigation */}
      <div
        className="
          flex
          items-center
          justify-between
          gap-3
          border-t
          border-brand-teal/10
          pt-6
        "
      >
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={submitting}
          className="
            h-11
            rounded-full
            px-4
            text-brand-teal
            hover:bg-brand-mint/35
          "
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>

        <Button
          data-tour="create-trip-submit"
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="
            h-11
            rounded-full
            bg-brand-yellow
            px-7
            font-semibold
            text-brand-deep
            hover:bg-brand-yellow/90
          "
        >
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </div>
  );
}
