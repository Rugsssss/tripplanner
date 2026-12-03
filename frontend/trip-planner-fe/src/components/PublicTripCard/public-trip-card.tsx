import {
  ArrowUpRight,
  CalendarDays,
  Copy,
  Globe2,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import TripCopyDialog from "@/components/TripCopyDialog/trip-copy-dialog";
import { useTripImage } from "@/hooks/useTripImage";
import { openTrip } from "@/utils/open-trip";
import { useCountry } from "@/hooks/useCountry";
import CountryFlag from "@/components/CountryFlag/country-flag";
import type { Trip } from "@/types/trip";

interface PublicTripCardProps {
  trip: Trip;
}

export default function PublicTripCard({ trip }: PublicTripCardProps) {
  const navigate = useNavigate();
  const days = tripDays(trip.startDate, trip.endDate);
  const image = useTripImage(trip.destination, trip.name, trip.coverImageUrl);
  const country = useCountry(trip.destination);

  return (
    <article className="group overflow-hidden rounded-3xl bg-brand-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <button
        type="button"
        onClick={(event) =>
          openTrip(
            navigate,
            trip,
            event.currentTarget.closest("article"),
            image.src,
          )
        }
        data-trip-image
        className="relative block aspect-[16/9] w-full overflow-hidden bg-brand-teal text-left"
      >
        {image.src && (
          <img
            src={image.src}
            onError={image.onError}
            alt={trip.destination}
            className="h-full w-full object-cover transition duration-500 animate-in fade-in group-hover:scale-[1.04]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/65 via-transparent to-transparent" />

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          {trip.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-3 py-1.5 text-xs font-semibold text-brand-deep">
              <Sparkles className="size-3.5" />
              TripPlanner pick
            </span>
          )}

          {trip.template && !trip.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-3 py-1.5 text-xs font-semibold text-brand-deep">
              <Sparkles className="size-3.5" />
              TripPlanner template
            </span>
          )}

          <span className="inline-flex items-center gap-1 rounded-full bg-brand-mint/95 px-3 py-1.5 text-xs font-semibold text-brand-deep">
            <Globe2 className="size-3.5" />
            Public
          </span>
        </div>

        <CountryFlag country={country} className="absolute bottom-4 left-4" />

        <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-brand-white/95 text-brand-deep">
          <ArrowUpRight className="size-4" />
        </span>
      </button>

      <div className="p-5">
        <h3 className="text-xl font-semibold tracking-tight text-brand-deep">
          {trip.name}
        </h3>
        <p className="mt-1 text-sm text-brand-ink">{trip.destination}</p>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-brand-ink">
          {days !== null && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              {days} {days === 1 ? "day" : "days"}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Copy className="size-3.5" />
            {trip.copyCount} {trip.copyCount === 1 ? "copy" : "copies"}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-brand-teal/10 pt-4">
          <button
            type="button"
            onClick={(event) =>
              openTrip(
                navigate,
                trip,
                event.currentTarget.closest("article"),
                image.src,
              )
            }
            className="text-sm font-semibold text-brand-teal hover:underline"
          >
            Preview itinerary
          </button>

          <TripCopyDialog trip={trip} buttonLabel="Use trip" />
        </div>
      </div>
    </article>
  );
}

function tripDays(start?: string, end?: string) {
  if (!start || !end) return null;

  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);

  return Math.floor((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
}
