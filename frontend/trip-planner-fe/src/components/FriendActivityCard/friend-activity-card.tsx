import { ArrowUpRight, CalendarDays, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTripImage } from "@/hooks/useTripImage";
import { openTrip } from "@/utils/open-trip";
import { useCountry } from "@/hooks/useCountry";
import CountryFlag from "@/components/CountryFlag/country-flag";
import type { FriendActivity } from "@/types/friend";

interface FriendActivityCardProps {
  activity: FriendActivity;
}

export default function FriendActivityCard({
  activity,
}: FriendActivityCardProps) {
  const navigate = useNavigate();
  const image = useTripImage(activity.destination, activity.tripName);
  const country = useCountry(activity.destination);

  return (
    <button
      type="button"
      onClick={(event) =>
        openTrip(
          navigate,
          {
            id: activity.tripId,
            name: activity.tripName,
            destination: activity.destination,
          },
          event.currentTarget,
          image.src,
        )
      }
      className="group overflow-hidden rounded-3xl bg-brand-teal text-left text-brand-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div data-trip-image className="relative aspect-[16/9] overflow-hidden">
        {image.src && (
          <img
            src={image.src}
            onError={image.onError}
            alt={activity.destination}
            className="h-full w-full object-cover transition duration-500 animate-in fade-in group-hover:scale-[1.04]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/65 via-transparent to-transparent" />

        <CountryFlag country={country} className="absolute bottom-4 left-4" />

        <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-brand-white/95 text-brand-deep">
          <ArrowUpRight className="size-4" />
        </span>
      </div>

      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-yellow">
          {activity.destination}
        </p>
        <h3 className="mt-2 text-xl font-semibold tracking-tight">
          {activity.tripName}
        </h3>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-brand-mint">
          <span className="flex items-center gap-1.5">
            <UserRound className="size-4" />
            {activity.ownerName}
          </span>

          {activity.durationDays && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4" />
              {activity.durationDays}{" "}
              {activity.durationDays === 1 ? "day" : "days"}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
