import { useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  UserPlus,
  Users,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import EmptyState from "@/components/EmptyState/empty-state";

import { useUserSearch } from "@/hooks/useUserSearch";

import type { UserSummary } from "@/types/user";

interface InviteStepProps {
  selected: UserSummary[];
  isAuthenticated: boolean;
  onToggle: (user: UserSummary) => void;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}

export default function InviteStep({
  selected,
  isAuthenticated,
  onToggle,
  onBack,
  onSkip,
  onNext,
}: InviteStepProps) {
  const [term, setTerm] = useState("");

  const { results, loading, error } = useUserSearch(term);

  const isSelected = (id: number) => selected.some((u) => u.id === id);

  return (
    <>
    <div className="space-y-6">
      {!isAuthenticated && (
        <div
          className="
            flex
            gap-3
            rounded-2xl
            bg-brand-yellow/20
            p-4
            text-sm
            text-brand-deep
          "
        >
          <UserPlus className="mt-0.5 size-5 shrink-0 text-brand-teal" />

          <p>
            Sign in to send invitations now. You can still create the trip and
            invite people later.
          </p>
        </div>
      )}

      {/* Selected summary */}
      {/* <InviteTripTour /> */}
      <div
        data-tour="travel-group"
        className="
          flex
          items-center
          justify-between
          rounded-2xl
          bg-brand-mint/35
          px-4
          py-3
        "
      >
        <div
          className="
            flex
            items-center
            gap-3
          "
        >
          <div
            className="
              grid
              size-9
              place-items-center
              rounded-xl
              bg-brand-teal
              text-brand-white
            "
          >
            <Users className="size-4" />
          </div>

          <div>
            <p
              className="
                text-sm
                font-semibold
                text-brand-deep
              "
            >
              Travel group
            </p>

            <p
              className="
                text-xs
                text-brand-ink
              "
            >
              {selected.length === 0
                ? "No one invited yet"
                : `${selected.length} ${selected.length === 1 ? "person" : "people"} selected`}
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div data-tour="invite-search">
        <label
          htmlFor="invite-search"
          className="
            mb-2
            block
            text-sm
            font-semibold
            text-brand-deep
          "
        >
          Find people
        </label>

        <div className="relative">
          <Search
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
            id="invite-search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search by name or username..."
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

      {/* Results */}
      <div
        data-tour="invite-results"
        className="
          max-h-[310px]
          space-y-2
          overflow-y-auto
          pr-1
        "
      >
        {loading ? (
          Array.from({
            length: 4,
          }).map((_, i) => (
            <div
              key={i}
              className="
                flex
                items-center
                gap-4
                rounded-2xl
                border
                border-brand-teal/10
                p-3
              "
            >
              <Skeleton className="size-11 rounded-full" />

              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))
        ) : error ? (
          <EmptyState title="Couldn't load people" description={error} />
        ) : results.length === 0 ? (
          <EmptyState
            title="No matches"
            description="Try a different name or username."
          />
        ) : (
          results.map((user) => {
            const active = isSelected(user.id);

            return (
              <button
                key={user.id}
                type="button"
                onClick={() => onToggle(user)}
                className={
                  active
                    ? `
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-2xl
                        border
                        border-brand-teal
                        bg-brand-mint/35
                        p-3
                        text-left
                        transition
                      `
                    : `
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-2xl
                        border
                        border-brand-teal/10
                        bg-brand-white
                        p-3
                        text-left
                        transition
                        hover:border-brand-teal/30
                        hover:bg-brand-mint/15
                      `
                }
              >
                <div
                  className="
                      grid
                      size-11
                      shrink-0
                      place-items-center
                      rounded-full
                      bg-brand-mint
                      text-sm
                      font-semibold
                      text-brand-deep
                    "
                >
                  {getInitials(user.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className="
                        truncate
                        text-sm
                        font-semibold
                        text-brand-deep
                      "
                  >
                    {user.name}
                  </p>

                  <p
                    className="
                        truncate
                        text-xs
                        text-brand-ink
                      "
                  >
                    @{user.handle}
                  </p>
                </div>

                <div
                  className={
                    active
                      ? `
                          grid
                          size-9
                          place-items-center
                          rounded-full
                          bg-brand-teal
                          text-brand-white
                        `
                      : `
                          grid
                          size-9
                          place-items-center
                          rounded-full
                          bg-brand-mint
                          text-brand-deep
                        `
                  }
                >
                  {active ? (
                    <Check className="size-4" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Navigation */}
      <div
        className="
          flex
          flex-wrap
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
          "
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>

        <div
          className="
            flex
            items-center
            gap-2
          "
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onSkip}
            className="
              h-11
              rounded-full
              px-4
              text-brand-ink
              hover:bg-brand-mint/35
            "
          >
            Skip for now
          </Button>

          <Button
            data-tour="invite-continue"
            type="button"
            onClick={onNext}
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
            Continue
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
    </>
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
