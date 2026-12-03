import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, MapPin, UserCheck, UserPlus, Users } from "lucide-react";
import { getPublicProfile } from "@/api/users.api";
import type { PublicProfile } from "@/types/user";
import MainLayout from "@/layouts/main-layout";
import UserAvatar from "@/components/Avatar/user-avatar";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFollowing } from "@/hooks/useFollowing";
import { ApiError } from "@/api/http";

export default function PublicProfilePage() {
  const { userId } = useParams();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);
  const [followPending, setFollowPending] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const { user, loading: userLoading } = useCurrentUser();
  const {
    loading: followingLoading,
    isFollowing,
    followId,
    unfollow,
    requiresAuth,
  } = useFollowing();

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!userId || !/^\d+$/.test(userId)) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        const result = await getPublicProfile(Number(userId));
        if (active) {
          setProfile(result);
          setFollowerCount(result.followers);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [userId]);

  async function toggleFollow() {
    if (!profile) return;
    setFollowPending(true);
    setFollowError(null);
    try {
      if (isFollowing(profile.id)) {
        await unfollow(profile.id);
        setFollowerCount((count) => Math.max(0, count - 1));
      } else {
        await followId(profile.id);
        setFollowerCount((count) => count + 1);
      }
    } catch (error) {
      setFollowError(
        error instanceof ApiError
          ? error.message
          : "Could not update your travel network. Please try again.",
      );
    } finally {
      setFollowPending(false);
    }
  }

  return (
    <MainLayout>
      <div className="mx-auto max-w-5xl">
      <section className="rounded-[2rem] bg-brand-teal p-8 text-brand-white shadow-lg sm:p-10">
        {loading ? (
          <p role="status" className="text-brand-mint">Loading profile…</p>
        ) : error || !profile ? (
          <div>
            <h1 className="text-2xl font-semibold">Profile unavailable</h1>
            <p className="mt-2 text-brand-mint">
              This profile could not be found.
            </p>
          </div>
        ) : (
          <>
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-6">
            <UserAvatar
              avatar={profile.avatar ?? undefined}
              name={profile.name}
              className="size-24 shrink-0 text-2xl"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                Traveller profile
              </p>
              <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight sm:text-4xl">
                {profile.name}
              </h1>
              <p className="mt-3 flex items-center gap-2 text-sm text-brand-mint">
                <CalendarDays className="size-4 shrink-0" />
                Joined{" "}
                {new Date(profile.createdAt).toLocaleDateString("en-AU", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            </div>
            {user?.id === profile.id ? (
              <Link
                to="/profile"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-brand-yellow px-6 text-sm font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                View your profile
              </Link>
            ) : userLoading || followingLoading ? (
              <Button disabled className="h-11 shrink-0 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep">
                Loading…
              </Button>
            ) : requiresAuth ? (
              <Link
                to="/login"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-brand-yellow px-6 text-sm font-semibold text-brand-deep hover:bg-brand-yellow/90"
              >
                Sign in to follow
              </Link>
            ) : (
              <Button
                onClick={toggleFollow}
                disabled={followPending}
                variant={isFollowing(profile.id) ? "outline" : "default"}
                className={isFollowing(profile.id)
                  ? "h-11 shrink-0 rounded-full border-brand-mint bg-transparent px-6 font-semibold text-white hover:bg-white/10"
                  : "h-11 shrink-0 rounded-full bg-brand-yellow px-6 font-semibold text-brand-deep hover:bg-brand-yellow/90"}
              >
                {isFollowing(profile.id)
                  ? <UserCheck className="size-4" />
                  : <UserPlus className="size-4" />}
                {followPending
                  ? "Updating…"
                  : isFollowing(profile.id)
                    ? "Following"
                    : "Follow"}
              </Button>
            )}
          </div>
          {followError && (
            <p role="alert" className="mt-4 text-sm text-red-200">
              {followError}
            </p>
          )}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:max-w-md">
            <ProfileStat icon={Users} value={followerCount} label="Followers" />
            <ProfileStat icon={UserCheck} value={profile.following} label="Following" />
          </div>
          <div className="mt-9 border-t border-white/15 pt-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                  Out in the world
                </p>
                <h2 className="mt-1 text-2xl font-semibold">Public trips</h2>
              </div>
              <p className="text-sm text-brand-mint">
                {profile.publicTrips.length}{" "}
                {profile.publicTrips.length === 1 ? "trip" : "trips"} shared
              </p>
            </div>
            {profile.publicTrips.length > 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {profile.publicTrips.map((trip) => (
                  <article
                    key={trip.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-white/5"
                  >
                    {trip.coverImageUrl && (
                      <img
                        src={trip.coverImageUrl}
                        alt=""
                        className="h-36 w-full object-cover"
                        loading="lazy"
                      />
                    )}
                    <div className="p-5">
                      <h3 className="text-lg font-semibold">{trip.name}</h3>
                      <p className="mt-1 flex items-center gap-2 text-sm text-brand-mint">
                        <MapPin className="size-4 shrink-0" />
                        {trip.destination}
                      </p>
                      {(trip.startDate || trip.endDate) && (
                        <p className="mt-3 flex items-center gap-2 text-xs text-brand-mint">
                          <CalendarDays className="size-3.5 shrink-0" />
                          {formatTripDates(trip.startDate, trip.endDate)}
                        </p>
                      )}
                      {trip.description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-white/85">
                          {trip.description}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl bg-white/5 p-5 text-sm leading-6 text-brand-mint">
                No public trips shared yet. Follow {profile.name} to keep up
                when they share their next adventure.
              </p>
            )}
          </div>
          </>
        )}
      </section>
      </div>
    </MainLayout>
  );
}

function ProfileStat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Users;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-2xl bg-white/5 p-4">
      <div className="flex items-center gap-2 text-brand-mint">
        <Icon className="size-4" />
        <span className="text-sm">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function formatTripDates(start: string | null, end: string | null) {
  const format = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  if (start && end) return `${format(start)} – ${format(end)}`;
  if (start) return `From ${format(start)}`;
  return `Until ${format(end!)}`;
}
