import { Search, UserCheck, UserPlus, Users, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import MainLayout from "@/layouts/main-layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FriendActivityCard from "@/components/FriendActivityCard/friend-activity-card";
import { useUserSearch } from "@/hooks/useUserSearch";
import { useFollowing } from "@/hooks/useFollowing";
import { useFriendActivity } from "@/hooks/useFriendActivity";
import { useFollows } from "@/hooks/userFollows";
import { ApiError } from "@/api/http";
import type { UserSummary } from "@/types/user";
import FriendsTour from "@/components/Tutorial/FriendsTour";
export default function Friends() {
  const [term, setTerm] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { results, loading: searching } = useUserSearch(term);
  const {
    following,
    loading: followingLoading,
    isFollowing,
    follow,
    unfollow,
  } = useFollowing();
  const { followers, loading: networkLoading } = useFollows();
  const {
    activity,
    loading: activityLoading,
    refetch: refetchActivity,
  } = useFriendActivity();

  const isSearching = term.trim().length > 0;
  const discoverPeople = results.filter((user) => !isFollowing(user.id)).slice(0, 6);

  async function handleFollow(user: UserSummary) {
    setActionError(null);

    try {
      await follow(user);
      refetchActivity();
    } catch (error) {
      setActionError(followErrorMessage(error));
    }
  }

  async function handleUnfollow(userId: number) {
    setActionError(null);

    try {
      await unfollow(userId);
      refetchActivity();
    } catch (error) {
      setActionError(followErrorMessage(error));
    }
  }

  return (
    <MainLayout>
      <FriendsTour />
      <div className="mx-auto w-full max-w-[1550px]">
        <section className="rounded-[2rem] bg-brand-teal p-7 text-brand-white shadow-lg sm:p-9">
          <div className="grid gap-7 lg:grid-cols-[1fr_0.8fr] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                Your travel network
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
                Friends
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-brand-mint">
                Find people, follow their public trips and keep up with what your network is planning.
              </p>
            </div>

            <div className="relative" data-tour="friends-search">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-teal/60" />
              <Input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search by name or username..."
                className="h-12 rounded-full border-0 bg-brand-white pl-11 text-brand-deep placeholder:text-brand-ink/50"
              />
            </div>
          </div>
        </section>

        <section className="mt-6 grid grid-cols-3 gap-4"   data-tour="friends-stats">
          <Stat value={following.length} label="Following" icon={UserCheck} />
          <Stat value={followers.length} label="Followers" icon={Users} />
          <Stat value={activity.length} label="Visible trips" icon={UserPlus} />
        </section>

        {actionError && (
          <p className="mt-5 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger">
            {actionError}
          </p>
        )}

        <section className="mt-10"   data-tour="discover-people">
          <SectionHeading
            title={isSearching ? "Search results" : "Discover people"}
            description={
              isSearching
                ? `People matching “${term}”`
                : "People you can add to your travel network"
            }
          />

          {searching ? (
            <PeopleGridSkeleton />
          ) : (isSearching ? results : discoverPeople).length === 0 ? (
            <EmptyPanel text={isSearching ? "No people match that search." : "You're following everyone we can suggest right now."} />
          ) : (
            <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(isSearching ? results : discoverPeople).map((person) => {
                const active = isFollowing(person.id);

                return (
                  <PersonCard
                    key={person.id}
                    person={person}
                    action={
                      <Button
                        onClick={() =>
                          active ? handleUnfollow(person.id) : handleFollow(person)
                        }
                        variant={active ? "outline" : "default"}
                        className={
                          active
                            ? "h-10 rounded-full border-brand-teal/20 bg-transparent px-4 text-brand-teal"
                            : "h-10 rounded-full bg-brand-yellow px-4 font-semibold text-brand-deep hover:bg-brand-yellow/90"
                        }
                      >
                        {active ? "Following" : "Follow"}
                      </Button>
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-10 grid gap-8 xl:grid-cols-2">
          <div data-tour="following-list">
            <SectionHeading
              title="Following"
              description="People whose public trips appear in your feed"
            />

            {followingLoading ? (
              <PeopleListSkeleton />
            ) : following.length === 0 ? (
              <EmptyPanel text="You aren't following anyone yet." />
            ) : (
              <div className="stagger space-y-3">
                {following.map((person) => (
                  <PersonCard
                    key={person.id}
                    person={person}
                    compact
                    action={
                      <Button
                        variant="outline"
                        onClick={() => handleUnfollow(person.id)}
                        className="h-9 rounded-full border-brand-teal/20 bg-transparent px-4 text-brand-teal"
                      >
                        Unfollow
                      </Button>
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div data-tour="followers-list">
            <SectionHeading
              title="Followers"
              description="People who follow your public travel plans"
            />

            {networkLoading ? (
              <PeopleListSkeleton />
            ) : followers.length === 0 ? (
              <EmptyPanel text="No followers yet." />
            ) : (
              <div className="stagger space-y-3">
                {followers.map((person) => {
                  const active = isFollowing(person.id);
                  return (
                    <PersonCard
                      key={person.id}
                      person={person}
                      compact
                      action={
                        <Button
                          onClick={() =>
                            active ? handleUnfollow(person.id) : handleFollow(person)
                          }
                          variant={active ? "outline" : "default"}
                          className={
                            active
                              ? "h-9 rounded-full border-brand-teal/20 bg-transparent px-4 text-brand-teal"
                              : "h-9 rounded-full bg-brand-yellow px-4 font-semibold text-brand-deep hover:bg-brand-yellow/90"
                          }
                        >
                          {active ? "Following" : "Follow back"}
                        </Button>
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="mt-12 pb-8"   data-tour="friends-activity">
          <SectionHeading
            title="Friends are planning"
            description="Public trips and shared trips from people you follow"
          />

          {activityLoading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-72 animate-pulse rounded-3xl bg-brand-teal/15" />
              ))}
            </div>
          ) : activity.length === 0 ? (
            <EmptyPanel text="Nothing from your network yet. Follow people to build your feed." />
          ) : (
            <div className="stagger grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {activity.map((item) => (
                <FriendActivityCard key={item.tripId} activity={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-semibold tracking-tight text-brand-deep">{title}</h2>
      <p className="mt-1 text-sm text-brand-ink">{description}</p>
    </div>
  );
}

function PersonCard({
  person,
  action,
  compact = false,
}: {
  person: UserSummary;
  action: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 rounded-3xl bg-brand-white shadow-sm ${compact ? "p-4" : "p-5"}`}>
      <div className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-teal text-sm font-semibold text-brand-white">
        {getInitials(person.name)}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-brand-deep">{person.name}</p>
        <p className="truncate text-sm text-brand-ink">@{person.handle}</p>
      </div>

      {action}
    </div>
  );
}

function Stat({
  value,
  label,
  icon: Icon,
}: {
  value: number;
  label: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-3xl bg-brand-teal p-5 text-brand-white shadow-sm">
      <Icon className="size-5 text-brand-yellow" />
      <p className="mt-4 text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-brand-mint">{label}</p>
    </div>
  );
}

function EmptyPanel({ text }: { text: string }) {
  return (
    <div className="rounded-3xl border border-brand-teal/15 bg-brand-white/40 px-6 py-10 text-sm text-brand-ink">
      {text}
    </div>
  );
}

function PeopleGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="h-24 animate-pulse rounded-3xl bg-brand-teal/15" />
      ))}
    </div>
  );
}

function PeopleListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="h-20 animate-pulse rounded-3xl bg-brand-teal/15" />
      ))}
    </div>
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

function followErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.isUnauthorized) {
    return "Sign in to update your network.";
  }
  return "Couldn't update your network. Please try again.";
}
