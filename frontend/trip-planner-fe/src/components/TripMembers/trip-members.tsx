import { useMemo, useState } from "react";

import {
  Check,
  Crown,
  Mail,
  Search,
  Settings2,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useTripMembers } from "@/hooks/useTripMembers";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useUserSearch } from "@/hooks/useUserSearch";

import { inviteToTrip } from "@/api/invitations.api";
import { removeTripMember } from "@/api/tripMembers.api";

interface TripMembersProps {
  tripId: string;
  readOnly?: boolean;
}

export default function TripMembers({
  tripId,
  readOnly = false,
}: TripMembersProps) {
  const { members, loading, error, refetch } = useTripMembers(tripId);

  const { user } = useCurrentUser();

  const [manageOpen, setManageOpen] = useState(false);

  const [term, setTerm] = useState("");

  const [message, setMessage] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<number | null>(null);

  const { results, loading: searchLoading } = useUserSearch(term);

  const currentMembership = members.find(
    (member) => member.userId === user?.id,
  );

  const canManage = currentMembership?.role === "OWNER" && !readOnly;

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.userId)),
    [members],
  );

  const inviteCandidates = results.filter(
    (candidate) => candidate.id !== user?.id && !memberIds.has(candidate.id),
  );

  async function invite(userId: number, name: string) {
    setBusyId(userId);
    setMessage(null);

    try {
      await inviteToTrip(Number(tripId), userId);

      setMessage(`Invitation sent to ${name}.`);
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Could not send invitation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(userId: number, name: string) {
    if (!window.confirm(`Remove ${name} from this trip?`)) {
      return;
    }

    setBusyId(userId);
    setMessage(null);

    try {
      await removeTripMember(tripId, userId);

      setMessage(`${name} was removed from the trip.`);

      refetch();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Could not remove this member.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className="
        h-full
        rounded-3xl
        bg-brand-white
        p-6
        shadow-sm
      "
    >
      {/* Header */}
      <div
        className="
          flex
          items-start
          justify-between
          gap-4
        "
      >
        <div>
          <h3
            className="
              text-xl
              font-semibold
              text-brand-deep
            "
          >
            Trip members
          </h3>

          <p
            className="
              mt-1
              text-sm
              text-brand-ink
            "
          >
            {members.length} {members.length === 1 ? "traveller" : "travellers"}
          </p>
        </div>

        <div
          className="
            flex
            items-center
            gap-2
          "
        >
          {/* Owner controls */}
          {canManage && (
            <Button
              onClick={() => setManageOpen((current) => !current)}
              className="
                h-10
                rounded-full
                bg-brand-yellow
                px-5
                font-semibold
                text-brand-deep
                shadow-sm
                hover:bg-brand-yellow/90
              "
            >
              <Settings2 className="size-4" />

              {manageOpen ? "Close" : "Edit members"}
            </Button>
          )}

          <div
            className="
              grid
              size-10
              place-items-center
              rounded-xl
              bg-brand-mint
              text-brand-deep
            "
          >
            <Users className="size-4" />
          </div>
        </div>
      </div>

      {/* Members */}
      {loading ? (
        <p
          className="
            mt-6
            text-sm
            text-brand-ink
          "
        >
          Loading members…
        </p>
      ) : error ? (
        <p
          className="
            mt-6
            text-sm
            text-brand-danger
          "
        >
          {error}
        </p>
      ) : (
        <div className="stagger mt-5 space-y-2">
          {members.map((member) => (
            <div
              key={member.id}
              className="
                  flex
                  items-center
                  gap-3
                  rounded-2xl
                  bg-brand-mint/20
                  p-3
                "
            >
              <div
                className="
                    grid
                    size-10
                    shrink-0
                    place-items-center
                    rounded-full
                    bg-brand-teal
                    text-sm
                    font-semibold
                    text-brand-white
                  "
              >
                {getInitials(member.userName)}
              </div>

              <div
                className="
                    min-w-0
                    flex-1
                  "
              >
                <p
                  className="
                      truncate
                      text-sm
                      font-semibold
                      text-brand-deep
                    "
                >
                  {member.userName}
                </p>

                <p
                  className="
                      mt-0.5
                      flex
                      items-center
                      gap-1
                      truncate
                      text-xs
                      text-brand-ink
                    "
                >
                  <Mail className="size-3" />

                  {member.userEmail}
                </p>
              </div>

              <span
                className={
                  member.role === "OWNER"
                    ? `
                        flex
                        items-center
                        gap-1
                        rounded-full
                        bg-brand-yellow
                        px-3
                        py-1
                        text-xs
                        font-semibold
                        text-brand-deep
                      `
                    : `
                        rounded-full
                        bg-brand-mint
                        px-3
                        py-1
                        text-xs
                        font-semibold
                        text-brand-deep
                      `
                }
              >
                {member.role === "OWNER" && <Crown className="size-3" />}

                {member.role === "OWNER" ? "Owner" : "Member"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Management panel */}
      {manageOpen && canManage && (
        <div
          className="
              mt-6
              border-t
              border-brand-teal/10
              pt-5
            "
        >
          <div
            className="
                flex
                items-center
                justify-between
                gap-3
              "
          >
            <div>
              <h4
                className="
                    font-semibold
                    text-brand-deep
                  "
              >
                Manage group
              </h4>

              <p
                className="
                    mt-1
                    text-xs
                    text-brand-ink
                  "
              >
                Invite new people or remove existing members.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setManageOpen(false)}
              className="
                  grid
                  size-8
                  place-items-center
                  rounded-full
                  text-brand-teal
                  hover:bg-brand-mint/30
                "
              aria-label="Close member management"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Invite search */}
          <div
            className="
                relative
                mt-4
              "
          >
            <Search
              className="
                  pointer-events-none
                  absolute
                  left-3.5
                  top-1/2
                  size-4
                  -translate-y-1/2
                  text-brand-teal/60
                "
            />

            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search people to invite..."
              className="
                  h-11
                  rounded-xl
                  border-brand-teal/20
                  bg-brand-white
                  pl-10
                  text-brand-deep
                "
            />
          </div>

          {/* Search results */}
          {term.trim().length > 0 && (
            <div
              className="
                  mt-3
                  max-h-56
                  space-y-1
                  overflow-y-auto
                "
            >
              {searchLoading ? (
                <p
                  className="
                      px-2
                      py-3
                      text-sm
                      text-brand-ink
                    "
                >
                  Searching…
                </p>
              ) : inviteCandidates.length === 0 ? (
                <p
                  className="
                      px-2
                      py-3
                      text-sm
                      text-brand-ink
                    "
                >
                  No new people found.
                </p>
              ) : (
                inviteCandidates.slice(0, 8).map((candidate) => (
                  <div
                    key={candidate.id}
                    className="
                            flex
                            items-center
                            gap-3
                            rounded-xl
                            px-2
                            py-2
                            hover:bg-brand-mint/15
                          "
                  >
                    <div
                      className="
                              grid
                              size-9
                              place-items-center
                              rounded-full
                              bg-brand-mint
                              text-xs
                              font-semibold
                              text-brand-deep
                            "
                    >
                      {getInitials(candidate.name)}
                    </div>

                    <div
                      className="
                              min-w-0
                              flex-1
                            "
                    >
                      <p
                        className="
                                truncate
                                text-sm
                                font-semibold
                                text-brand-deep
                              "
                      >
                        {candidate.name}
                      </p>

                      <p
                        className="
                                truncate
                                text-xs
                                text-brand-ink
                              "
                      >
                        @{candidate.handle}
                      </p>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => invite(candidate.id, candidate.name)}
                      disabled={busyId === candidate.id}
                      className="
                              rounded-full
                              bg-brand-yellow
                              text-brand-deep
                              hover:bg-brand-yellow/90
                            "
                    >
                      <UserPlus className="size-3.5" />
                      Invite
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Existing members */}
          <div className="mt-5">
            <p
              className="
                  text-xs
                  font-semibold
                  uppercase
                  tracking-[0.12em]
                  text-brand-teal
                "
            >
              Current members
            </p>

            <div className="mt-2 space-y-1">
              {members
                .filter((member) => member.role !== "OWNER")
                .map((member) => (
                  <div
                    key={member.id}
                    className="
                          flex
                          items-center
                          gap-3
                          rounded-xl
                          px-2
                          py-2
                          hover:bg-brand-mint/15
                        "
                  >
                    <div
                      className="
                            grid
                            size-9
                            place-items-center
                            rounded-full
                            bg-brand-teal
                            text-xs
                            font-semibold
                            text-brand-white
                          "
                    >
                      {getInitials(member.userName)}
                    </div>

                    <span
                      className="
                            min-w-0
                            flex-1
                            truncate
                            text-sm
                            font-medium
                            text-brand-deep
                          "
                    >
                      {member.userName}
                    </span>

                    <button
                      type="button"
                      onClick={() => remove(member.userId, member.userName)}
                      disabled={busyId === member.userId}
                      className="
                            flex
                            items-center
                            gap-1
                            rounded-full
                            px-3
                            py-1.5
                            text-xs
                            font-semibold
                            text-brand-danger
                            hover:bg-brand-coral/10
                            disabled:opacity-50
                          "
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Feedback */}
          {message && (
            <div
              className="
                  mt-4
                  flex
                  items-start
                  gap-2
                  rounded-2xl
                  bg-brand-mint/25
                  px-4
                  py-3
                  text-sm
                  text-brand-deep
                "
            >
              <Check
                className="
                    mt-0.5
                    size-4
                    shrink-0
                    text-brand-teal
                  "
              />

              {message}
            </div>
          )}
        </div>
      )}
    </section>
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
