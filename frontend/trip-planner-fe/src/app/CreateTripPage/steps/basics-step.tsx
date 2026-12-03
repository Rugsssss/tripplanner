import { useState } from "react";
import {
  ArrowLeft,
  Loader2,
  SearchX,
  ArrowRight,
  CalendarDays,
  MapPin,
  Plane,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import DateInput from "@/components/DateInput/date-input";

import { checkDestination, type DestinationCheck } from "@/api/places.api";

import type { TripBasics } from "../types";

interface BasicsStepProps {
  value: TripBasics;
  onChange: (patch: Partial<TripBasics>) => void;
  onBack: () => void;
  onNext: () => void;
  showDescription?: boolean;
}

export default function BasicsStep({
  value,
  onChange,
  onBack,
  onNext,
  showDescription = false,
}: BasicsStepProps) {
  const datesValid =
    !value.startDate || !value.endDate || value.endDate >= value.startDate;

  // Destination the user has confirmed (checked, picked from suggestions, or
  // kept anyway), so Continue doesn't re-check it.
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<DestinationCheck | null>(null);

  const destination = value.destination.trim();

  async function handleContinue() {
    if (confirmed === destination) return onNext();

    setChecking(true);
    try {
      const result = await checkDestination(destination);
      if (result.valid) {
        setConfirmed(destination);
        onNext();
      } else {
        setProblem(result);
      }
    } catch {
      // Lookup service down: don't block trip creation over it.
      onNext();
    } finally {
      setChecking(false);
    }
  }

  function pickSuggestion(suggestion: string) {
    onChange({ destination: suggestion });
    setConfirmed(suggestion);
    setProblem(null);
  }

  function keepAnyway() {
    setConfirmed(destination);
    setProblem(null);
    onNext();
  }

  const canContinue =
    value.destination.trim() !== "" &&
    value.name.trim() !== "" &&
    value.startDate !== "" &&
    value.endDate !== "" &&
    datesValid;

  return (
    <div className="space-y-7">
      {/* Destination */}
      <div data-tour="trip-destination">
        <label
          htmlFor="trip-destination"
          className="
            mb-2
            block
            text-sm
            font-semibold
            text-brand-deep
          "
        >
          Destination
          <span className="ml-1 text-brand-danger">*</span>
        </label>

        <div className="relative">
          <MapPin
            className="
              pointer-events-none
              absolute
              left-4
              top-1/2
              size-4
              -translate-y-1/2
              text-brand-teal/60
            "
          />

          <Input
            id="trip-destination"
            value={value.destination}
            onChange={(e) => {
              setProblem(null);
              onChange({
                destination: e.target.value,
              });
            }}
            aria-invalid={problem !== null}
            aria-describedby={problem ? "trip-destination-problem" : undefined}
            placeholder="Tokyo, Japan"
            className="
              h-12
              rounded-xl
              border-brand-teal/20
              bg-brand-white
              pl-11
              text-brand-deep
placeholder:text-brand-ink/45
            "
          />
        </div>

        <p
          className="
            mt-2
            text-xs
            text-brand-ink/70
          "
        >
          City, country or anywhere your group is headed.
        </p>

        {problem && (
          <div
            id="trip-destination-problem"
            role="alert"
            className="mt-3 rounded-2xl border border-brand-coral/30 bg-brand-coral/10 p-4 animate-in fade-in slide-in-from-top-1 duration-300"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
              <SearchX className="size-4 shrink-0 text-brand-danger" />
              We couldn&apos;t find &ldquo;{destination}&rdquo; on the map.
            </p>

            {problem.suggestions.length > 0 && (
              <>
                <p className="mt-2 text-sm text-brand-ink">Did you mean:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {problem.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => pickSuggestion(suggestion)}
                      className="rounded-full bg-brand-teal px-3 py-1.5 text-sm font-medium text-brand-white transition-[transform,background-color] duration-200 hover:bg-brand-deep active:scale-95"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={keepAnyway}
              className="mt-3 text-sm font-medium text-brand-teal underline underline-offset-4 hover:text-brand-deep"
            >
              It&apos;s a real place, keep &ldquo;{destination}&rdquo;
            </button>
          </div>
        )}
      </div>

      {/* Trip name */}
      <div data-tour="trip-name">
        <label
          htmlFor="trip-name"
          className="
            mb-2
            block
            text-sm
            font-semibold
            text-brand-deep
          "
        >
          Trip name
          <span className="ml-1 text-brand-danger">*</span>
        </label>

        <div className="relative">
          <Plane
            className="
              pointer-events-none
              absolute
              left-4
              top-1/2
              size-4
              -translate-y-1/2
              text-brand-teal/60
            "
          />

          <Input
            id="trip-name"
            value={value.name}
            onChange={(e) =>
              onChange({
                name: e.target.value,
              })
            }
            placeholder="Japan 2026"
            className="
              h-12
              rounded-xl
              border-brand-teal/20
              bg-brand-white
              pl-11
              text-brand-deep
placeholder:text-brand-ink/45
            "
          />
        </div>
      </div>

      {/* Dates */}
      <div data-tour="trip-dates">
        <div
          className="
            mb-2
            flex
            items-center
            gap-2
          "
        >
          <CalendarDays className="size-4 text-brand-teal" />

          <span className="text-sm font-semibold text-brand-deep">
            Trip dates
            <span className="ml-1 text-brand-danger">*</span>
          </span>
        </div>

        <div
          className="
            grid
            grid-cols-1
            gap-4
            sm:grid-cols-2
          "
        >
          <div>
            <label
              htmlFor="trip-start"
              className="
                mb-2
                block
                text-xs
                font-medium
                text-brand-ink
              "
            >
              Start date
            </label>

            <DateInput
              id="trip-start"
              value={value.startDate}
              onChange={(startDate) =>
                onChange({
                  startDate,
                })
              }
              className="
                h-12
                rounded-xl
                border-brand-teal/20
                bg-brand-white
                text-brand-deep
              "
            />
          </div>

          <div>
            <label
              htmlFor="trip-end"
              className="
                mb-2
                block
                text-xs
                font-medium
                text-brand-ink
              "
            >
              End date
            </label>

            <DateInput
              id="trip-end"
              min={value.startDate || undefined}
              value={value.endDate}
              onChange={(endDate) =>
                onChange({
                  endDate,
                })
              }
              className={
                datesValid
                  ? `
                    h-12
                    rounded-xl
                    border-brand-teal/20
                    bg-brand-white
                    text-brand-deep
                  `
                  : `
                    h-12
                    rounded-xl
                    border-brand-coral
                    bg-brand-white
                    text-brand-deep
                  `
              }
            />

            {!datesValid && (
              <p
                className="
                  mt-2
                  text-xs
                  text-brand-danger
                "
              >
                End date can&apos;t be before the start date.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Optional notes saved with the trip */}
      {showDescription && <div>
        <label htmlFor="trip-description" className="mb-2 block text-sm font-semibold text-[#001e1d]">
          Trip description <span className="font-normal text-[#0f3433]">(optional)</span>
        </label>
        <textarea id="trip-description" rows={3} maxLength={2000}
          value={value.description} onChange={(e) => onChange({ description: e.target.value })}
          placeholder="A little about what you'd like to do..."
          className="w-full resize-y rounded-xl border border-[#004643]/20 bg-white p-3 text-sm text-[#001e1d] outline-none focus:border-[#004643]" />
      </div>}

      {/* Footer navigation */}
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
          className="
            h-11
            rounded-full
            px-4
            text-brand-teal
            hover:bg-brand-mint/35
            hover:text-brand-deep
          "
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>

        <Button
          data-tour="trip-continue"
          type="button"
          onClick={handleContinue}
          disabled={!canContinue || checking}
          className="
            h-11
            rounded-full
            bg-brand-yellow
            px-6
            font-semibold
            text-brand-deep
            hover:bg-brand-yellow/90
          "
        >
          {checking ? "Checking destination" : "Continue"}
          {checking ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ArrowRight className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
