import { Bell, Check, Plane, UserPlus, X, type LucideIcon } from "lucide-react";
import MainLayout from "@/layouts/main-layout";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/useNotifications";

export default function Notifications() {
  const {
    pendingInvitations,
    followBack,
    loading,
    error,
    accept,
    decline,
    followBackUser,
  } = useNotifications();

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-[1450px]">
        <section className="rounded-[2rem] bg-brand-teal p-7 text-brand-white shadow-lg sm:p-9">
          <div className="flex items-center gap-4">
            <div className="grid size-12 place-items-center rounded-2xl bg-brand-yellow text-brand-deep">
              <Bell className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-yellow">
                Notifications
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                Things that need your attention
              </h1>
              <p className="mt-2 text-sm text-brand-mint">
                Respond to trip invitations and people who have followed you.
              </p>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="mt-6 rounded-3xl bg-brand-white/45 p-8 text-brand-ink">
            Loading notifications…
          </div>
        ) : error ? (
          <div className="mt-6 rounded-3xl bg-brand-coral/10 p-6 text-brand-danger">
            {error}
          </div>
        ) : (
          <div className="mt-8 grid gap-8 xl:grid-cols-2">
            <section>
              <SectionTitle
                title="Trip invitations"
                description="Accept or decline invitations to join a trip."
                count={pendingInvitations.length}
              />

              {pendingInvitations.length === 0 ? (
                <EmptyNotification
                  icon={Plane}
                  title="No pending trip invitations"
                  description="New invitations will appear here."
                />
              ) : (
                <div className="stagger space-y-3">
                  {pendingInvitations.map((invitation) => (
                    <div
                      key={invitation.id}
                      className="rounded-3xl bg-brand-white p-5 shadow-sm"
                    >
                      <div className="flex items-start gap-4">
                        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-mint text-brand-deep">
                          <Plane className="size-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-brand-deep">
                            {invitation.tripName}
                          </h3>
                          <p className="mt-1 text-sm text-brand-ink">
                            {invitation.inviterName} invited you to join this trip.
                          </p>
                          <p className="mt-2 text-xs text-brand-ink/65">
                            {formatDate(invitation.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        <Button
                          onClick={() => accept(invitation.id)}
                          className="h-10 rounded-full bg-brand-yellow px-5 font-semibold text-brand-deep hover:bg-brand-yellow/90"
                        >
                          <Check className="size-4" />
                          Accept
                        </Button>

                        <Button
                          variant="outline"
                          onClick={() => decline(invitation.id)}
                          className="h-10 rounded-full border-brand-teal/20 bg-transparent px-5 text-brand-teal"
                        >
                          <X className="size-4" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionTitle
                title="Social"
                description="People following you who you can follow back."
                count={followBack.length}
              />

              {followBack.length === 0 ? (
                <EmptyNotification
                  icon={UserPlus}
                  title="You're all caught up"
                  description="New followers you don't follow yet will show here."
                />
              ) : (
                <div className="stagger space-y-3">
                  {followBack.map((person) => (
                    <div
                      key={person.id}
                      className="flex items-center gap-4 rounded-3xl bg-brand-white p-5 shadow-sm"
                    >
                      <div className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-teal text-sm font-semibold text-brand-white">
                        {getInitials(person.name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-brand-deep">
                          {person.name}
                        </h3>
                        <p className="truncate text-sm text-brand-ink">
                          @{person.handle} follows you
                        </p>
                      </div>

                      <Button
                        onClick={() => followBackUser(person)}
                        className="h-10 rounded-full bg-brand-yellow px-5 font-semibold text-brand-deep hover:bg-brand-yellow/90"
                      >
                        <UserPlus className="size-4" />
                        Follow back
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </MainLayout>
  );
}

function SectionTitle({
  title,
  description,
  count,
}: {
  title: string;
  description: string;
  count: number;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep">
          {title}
        </h2>
        <p className="mt-1 text-sm text-brand-ink">{description}</p>
      </div>

      <span className="rounded-full bg-brand-teal px-3 py-1 text-xs font-semibold text-brand-white">
        {count}
      </span>
    </div>
  );
}

function EmptyNotification({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-3xl border border-brand-teal/15 bg-brand-white/40 px-6 py-12 text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-mint text-brand-deep">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-4 font-semibold text-brand-deep">{title}</h3>
      <p className="mt-1 text-sm text-brand-ink">{description}</p>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
