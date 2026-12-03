import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toPng } from "html-to-image";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LogOut,
  MapPinned,
  Plane,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";

import MainLayout from "@/layouts/main-layout";
import ProfileHeader from "@/components/ProfileHeader/profile-header";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import { logout } from "@/api/auth.api";

import { useProfile } from "@/hooks/useProfile";
import { useProfileStats } from "@/hooks/useProfileStats";
import { useFollows } from "@/hooks/userFollows";

import { toast } from "@/components/ui/toast";
import { calculateAchievements } from "@/utils/achievements";
import UserAvatar from "@/components/Avatar/user-avatar";
import { useTravelWrapped } from "@/hooks/useTravelWrapped";
import { progressBar } from "@/utils/progress-bar";
import TravelWrappedExport from "@/components/TravelWrapped/TravelWrappedExport";

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();

  const achievementsRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const wrappedRef = useRef<HTMLDivElement>(null);

  const {emailWrapped, copyWrapped, sendingEmail} = useTravelWrapped();

  const { user, loading, error } = useProfile();
  const { stats, loading: statsLoading, error: statsError } = useProfileStats();

  const { followers, following } = useFollows();
  const [followersOpen, setFollowersOpen] = useState(false);
  const [followingOpen, setFollowingOpen] =
    useState(false);

  const [exportType, setExportType] =
    useState<
      "instagram-post"
      | "instagram-story"
      | "facebook"
      | "x-post"
    >("instagram-post");

  // These counts come from the member's real trips on the backend.
  const tripCount = stats?.completedTrips ?? 0;
  const destinationCount = stats?.destinations ?? 0;
  const upcomingCount = stats?.upcomingTrips ?? 0;
  const daysTravelled = stats?.daysTravelled ?? 0;
  const favouriteTravelDay = stats?.favouriteTravelDay ?? "None";
  const achievements = stats ? calculateAchievements(stats) : [];
  const topAchievement = achievements.filter((item) => item.unlocked).at(-1)?.title ?? "Explorer";

  useEffect(() => {
    if (location.state?.success) {
      toast.add({
        title: "Success",
        description: location.state.success,
        type: "success",
      });
    }
  }, [location.state]);

  async function handleLogout() {
    try {
      await logout();
      window.location.href = "/login";
    } catch (error) {
      console.error(error);
    }
  }

  async function handleCopyWrapped() {
    const wrappedText = `
        🎒 TRIPPLANNER WRAPPED

        ✈️ ${tripCount} Trips
        ${progressBar(tripCount, 10, "🧳")}

        🌍 ${destinationCount} Destinations
        ${progressBar(destinationCount, 10, "🌍")}

        🛫 ${daysTravelled} Days travelled
        ${progressBar(daysTravelled, 60, "✈️")}

        🏆 ${topAchievement}

        #TripPlanner
        `.trim();

      await copyWrapped(wrappedText);
  }

  async function downloadWrapped(
    type:
      | "instagram-post"
      | "instagram-story"
      | "facebook"
      | "x-post",
    fileName: string,
  ) {
    try {
      flushSync(() => {
        setExportType(type);
      });

      await new Promise((resolve) =>
        setTimeout(resolve, 100),
      );

      if (!wrappedRef.current) {
        toast.add({
          title: "Download Failed",
          description:
            "Unable to find the export image.",
          type: "error",
        });

        return;
      }

      const dataUrl = await toPng(
        wrappedRef.current,
        {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: "#004643",
        },
      );

      const link =
        document.createElement("a");

      link.download = fileName;
      link.href = dataUrl;
      link.click();

      toast.add({
        title: "Downloaded!",
        description:
          "Travel Wrapped saved as an image.",
        type: "success",
      });
    } catch (error) {
      console.error(error);

      toast.add({
        title: "Download Failed",
        description:
          "We couldn't generate your Travel Wrapped image. Please try again.",
        type: "error",
      });
    }
  }

  async function handleInstagramPostDownload() {
    await downloadWrapped(
      "instagram-post",
      "tripplanner-instagram-post.png",
    );
  }

  async function handleInstagramStoryDownload() {
    await downloadWrapped(
      "instagram-story",
      "tripplanner-instagram-story.png",
    );
  }

  async function handleFacebookPostDownload() {
    await downloadWrapped(
      "facebook",
      "tripplanner-facebook-post.png",
    );
  }

  async function handleXPostDownload() {
    await downloadWrapped(
      "x-post",
      "tripplanner-x-post.png",
    );
  }

  async function shareProfile() {
    await navigator.clipboard.writeText(
      `${window.location.origin}/profile/${user?.id}`
    );

    toast.add({
      title: "Profile link copied",
      description:
        "Share your profile with other travellers.",
      type: "success",
    });
  }

  if (loading || statsLoading) {
    return (
      <MainLayout>
        <div
          className="
            rounded-3xl
            bg-brand-white/50
            p-10
            text-brand-ink
          "
        >
          Loading profile…
        </div>
      </MainLayout>
    );
  }

  if (error || statsError || !user || !stats) {
    return (
      <MainLayout>
        <div
          className="
            rounded-3xl
            bg-brand-white/50
            p-10
            text-brand-danger
          "
        >
          Unable to load your profile.
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div
        className="
          mx-auto
          w-full
          max-w-[1500px]
        "
      >
        {/* HERO */}
        <ProfileHeader
          name={user.name}
          username={user.email}
            avatar={user.avatar}
          joinedDate={new Date(user.createdAt).toLocaleDateString("en-AU", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
          followersCount={followers.length}
          followingCount={following.length}
          onFollowersClick={() =>
            setFollowersOpen(true)
          }
          onFollowingClick={() =>
            setFollowingOpen(true)
          }
          sendEmail={emailWrapped}
          copyWrapped={handleCopyWrapped}
          onEdit={() =>
            navigate("/profile/edit")
          }
          sendingEmail={sendingEmail}
          downloadInstagramPost={handleInstagramPostDownload}
          downloadInstagramStory={handleInstagramStoryDownload}
          downloadFacebookPost={handleFacebookPostDownload}
          downloadXPost={handleXPostDownload}
          shareProfile={shareProfile}
        />
        
        <div
          style={{
            position: "fixed",
            top: 0,
            left: "-10000px",
          }}
        >
          <div ref={wrappedRef}> 
             <TravelWrappedExport
                type={exportType}
                tripCount={tripCount}
                destinationCount={destinationCount}
                daysTravelled={daysTravelled}
                achievement={topAchievement}
              />
          </div>
         
        </div>

        {/* STATS */}
        <section className="mt-6">
          <div className="flex items-center gap-10">
            <button
              type="button"
              onClick={() =>
                statsRef.current?.scrollBy({
                  left: -300,
                  behavior: "smooth",
                })
              }
              className="
                grid
                size-10
                shrink-0
                place-items-center
                rounded-full
                bg-brand-teal
                text-white
              "
            >
              <ChevronLeft />
            </button>

            <div
              ref={statsRef}
              className="
                flex
                gap-2
                overflow-x-auto
                scroll-smooth
                pb-2
              "
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              <StatCard
                icon={Plane}
                value={tripCount}
                label="Completed trips"
              />
          <StatCard icon={MapPinned} value={daysTravelled} label="Days travelled" />

              <StatCard
                icon={CalendarClock}
                value={upcomingCount}
                label="Upcoming"
              />

              <StatCard
                icon={CalendarDays}
                value={favouriteTravelDay}
                label="Favourite Day"
              />

              <StatCard
                icon={Briefcase}
                value={stats?.activeTrips ?? 0}
                label="Active trips"
              />

              <StatCard
                icon={Users}
                value={destinationCount}
                label="Destinations visited"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                statsRef.current?.scrollBy({
                  left: 300,
                  behavior: "smooth",
                })
              }
              className="
                grid
                size-10
                shrink-0
                place-items-center
                rounded-full
                bg-brand-teal
                text-white
              "
            >
              <ChevronRight />
            </button>
          </div>
        </section>

        {/* TRAVEL ACHIEVEMENTS */}
        <section className="mt-10">
          <h2
            className="
              text-2xl
              font-semibold
              text-brand-deep
            "
          >
            Travel Achievements
          </h2>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                achievementsRef.current?.scrollBy({
                  left: -300,
                  behavior: "smooth",
                })
              }
              className="
                grid
                size-10
                shrink-0
                place-items-center
                rounded-full
                bg-brand-teal
                text-white
                transition
                hover:bg-brand-teal-hover
              "
            >
              <ChevronLeft className="size-5" />
            </button>

            <div
              ref={achievementsRef}
              className="
                flex
                gap-4
                overflow-x-auto
                scroll-smooth
                pb-2
              "
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              {achievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className={
                    achievement.unlocked
                      ? `
                        min-w-[260px]
                        rounded-3xl
                        bg-brand-white
                        p-5
                        shadow-sm
                      `
                      : `
                        min-w-[260px]
                        rounded-3xl
                        bg-[#f4f4f4]
                        p-5
                        opacity-50
                      `
                  }
                >
                  <div className="text-4xl">
                    {achievement.icon}
                  </div>

                  <h3
                    className="
                      mt-3
                      font-semibold
                      text-brand-deep
                    "
                  >
                    {achievement.title}
                  </h3>

                  <p
                    className="
                      mt-1
                      text-sm
                      text-brand-ink
                    "
                  >
                    {achievement.description}
                  </p>

                  <div
                    className="
                      mt-4
                      text-xs
                      font-semibold
                    "
                  >
                    {achievement.unlocked ? (
                      <span className="text-green-600">
                        ✅ Unlocked
                      </span>
                    ) : (
                      <span className="text-gray-500">
                        🔒 Locked
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                achievementsRef.current?.scrollBy({
                  left: 300,
                  behavior: "smooth",
                })
              }
              className="
                grid
                size-10
                shrink-0
                place-items-center
                rounded-full
                bg-brand-teal
                text-white
                transition
                hover:bg-brand-teal-hover
              "
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
          
        </section>

        {/* ACCOUNT */}
        <section className="mt-10">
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
              Your account
            </p>

            <h2
              className="
                mt-2
                text-3xl
                font-semibold
                tracking-tight
                text-brand-deep
              "
            >
              Profile & preferences
            </h2>

            <p
              className="
                mt-2
                text-sm
                text-brand-ink
              "
            >
              Manage your personal details, privacy and account security.
            </p>
          </div>

          <div
            className="
              mt-6
              grid
              grid-cols-1
              gap-4
              md:grid-cols-2
            "
          >
            <AccountCard
              icon={UserRound}
              title="Edit profile"
              description="Update your name and profile picture."
              onClick={() => navigate("/profile/edit")}
            />

            <AccountCard
              icon={ShieldCheck}
              title="Privacy"
              description="Control who can discover your trips."
              onClick={() => navigate("/profile/privacy")}
            />

            <AccountCard
              icon={Settings}
              title="Account settings"
              description="Manage your email, password and account security."
              onClick={() => navigate("/profile/account-settings")}
            />

            <AccountCard
              icon={Users}
              title="Friends"
              description="View the people you follow and your followers."
              onClick={() => navigate("/friends")}
            />
          </div>
        </section>

        {/* LOGOUT */}
        <div
          className="
            mt-10
            flex
            items-center
            justify-between
            border-t
            border-brand-teal/15
            pb-6
            pt-6
          "
        >
          <div>
            <p
              className="
                font-semibold
                text-brand-deep
              "
            >
              Finished for now?
            </p>

            <p
              className="
                mt-1
                text-sm
                text-brand-ink
              "
            >
              End your current TripPlanner session.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleLogout}
            className="
              h-11
              rounded-full
              border-brand-coral/40
              bg-transparent
              px-6
              font-semibold
              text-brand-danger
              hover:bg-brand-coral/10
              hover:text-brand-danger
            "
          >
            <LogOut className="size-4" />
            Log out
          </Button>
        </div>
      </div>

      {/* FOLLOWERS */}
      <PeopleDialog
        open={followersOpen}
        onOpenChange={setFollowersOpen}
        title="Followers"
        people={followers}
        emptyText="No followers yet."
      />

      {/* FOLLOWING */}
      <PeopleDialog
        open={followingOpen}
        onOpenChange={setFollowingOpen}
        title="Following"
        people={following}
        emptyText="You're not following anyone yet."
      />
    </MainLayout>
  );
}

/* -------------------------------- */
/* STAT CARD                        */
/* -------------------------------- */

function StatCard({
  icon: Icon,
  value,
  label,
  onClick,
}: {
  icon: React.ElementType;
  value: number | string;
  label: string;
  onClick?: () => void;
}) {
  const content = (
    <>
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
        <Icon className="size-4" />
      </div>

      <p
        className="
          mt-6
          text-3xl
          font-semibold
          tracking-tight
          text-brand-white
        "
      >
        {value}
      </p>

      <p
        className="
          mt-1
          text-sm
          text-brand-mint
        "
      >
        {label}
      </p>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="
          min-w-[240px]
          min-h-[180px]
          rounded-3xl
          bg-brand-teal
          p-5
          text-left
          shadow-sm
          transition
          hover:-translate-y-1
          hover:shadow-lg
        "
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className="
        min-w-[240px]
        min-h-[180px]
        rounded-3xl
        bg-brand-teal
        p-5
        shadow-sm
      "
    >
      {content}
    </div>
  );
}

/* -------------------------------- */
/* ACCOUNT CARD                     */
/* -------------------------------- */

function AccountCard({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group
        flex
        min-h-[135px]
        w-full
        items-center
        gap-4
        rounded-3xl
        bg-brand-white
        p-5
        text-left
        shadow-sm
        transition
        hover:-translate-y-0.5
        hover:shadow-md
      "
    >
      <div
        className="
          grid
          size-12
          shrink-0
          place-items-center
          rounded-2xl
          bg-brand-mint
          text-brand-deep
        "
      >
        <Icon className="size-5" />
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className="
            text-base
            font-semibold
            text-brand-deep
          "
        >
          {title}
        </h3>

        <p
          className="
            mt-1
            text-sm
            leading-6
            text-brand-ink
          "
        >
          {description}
        </p>
      </div>

      <div
        className="
          grid
          size-9
          shrink-0
          place-items-center
          rounded-full
          bg-brand-mint/30
          text-brand-teal
          transition
          group-hover:bg-brand-yellow
        "
      >
        <ArrowRight className="size-4" />
      </div>
    </button>
  );
}

/* -------------------------------- */
/* FOLLOW DIALOG                    */
/* -------------------------------- */

interface Person {
  id: number;
  name: string;
  email: string;
  avatar?: string;
}

function PeopleDialog({
  open,
  onOpenChange,
  title,
  people,
  emptyText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  people: Person[];
  emptyText: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="
          border-0
          bg-brand-white
          text-brand-deep
        "
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {people.length === 0 ? (
          <div
            className="
              rounded-2xl
              bg-brand-mint/25
              px-5
              py-8
              text-center
            "
          >
            <Users
              className="
                mx-auto
                size-7
                text-brand-teal
              "
            />

            <p
              className="
                mt-3
                text-sm
                text-brand-ink
              "
            >
              {emptyText}
            </p>
          </div>
        ) : (
          <div className="stagger space-y-2">
            {people.map((person) => (
              <div
                key={person.id}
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
                  {/* {getInitials(person.name)} */}
                  <UserAvatar
                    avatar={person.avatar}
                    name={person.name}
                    className="size-10"
                  />
                </div>

                <div>
                  <p
                    className="
                        text-sm
                        font-semibold
                        text-brand-deep
                      "
                  >
                    {person.name}
                  </p>

                  <p
                    className="
                        text-xs
                        text-brand-ink
                      "
                  >
                    {person.email}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}