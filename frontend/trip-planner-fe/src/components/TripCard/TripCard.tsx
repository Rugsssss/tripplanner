import { useNavigate } from "react-router-dom";

import {
  ArrowUpRight,
  CalendarDays,
  Globe2,
  LockKeyhole,
  MapPin,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useTripImage } from "@/hooks/useTripImage";
import { openTrip } from "@/utils/open-trip";
import { useCountry } from "@/hooks/useCountry";
import CountryFlag from "@/components/CountryFlag/country-flag";
import type { TripMemberRole, TripVisibility } from "@/types/trip";

interface TripCardProps {
  id: number;
  code?: string;
  title: string;
  details?: string;
  role?: string;
  destination?: string | null;
  imageUrl?: string | null;
  dateLabel?: string;
  memberRole?: TripMemberRole | null;
  visibility?: TripVisibility;
  onDelete?: () => void;
}

export default function TripCard({
  id,
  code,
  title,
  details,
  role,
  destination,
  imageUrl,
  dateLabel,
  memberRole,
  visibility,
  onDelete,
}: TripCardProps) {
  const navigate = useNavigate();

  const image = useTripImage(destination ?? details, title, imageUrl);
  const country = useCountry(destination ?? details);

  const location = destination || details || "Destination";

  return (
    <Card
      role="link"
      tabIndex={0}
      aria-label={`Open ${title}`}
      onClick={(event) =>
        openTrip(
          navigate,
          { id, name: title, destination },
          event.currentTarget,
          image.src,
        )
      }
      onKeyDown={(event) => {
        // Only the card itself: Enter on the nested delete button must not open the trip.
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openTrip(
            navigate,
            { id, name: title, destination },
            event.currentTarget,
            image.src,
          );
        }
      }}
      className="group h-full w-full cursor-pointer overflow-hidden border-0 bg-brand-teal p-0 text-brand-white shadow-sm outline-none transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:ring-4 focus-visible:ring-brand-yellow"
    >
      <div
        data-trip-image
        className="relative aspect-[16/9] w-full overflow-hidden bg-brand-deep"
      >
        {image.src && (
          <img
            src={image.src}
            alt={location}
            loading="lazy"
            onError={image.onError}
            className="h-full w-full object-cover transition-transform duration-500 animate-in fade-in group-hover:scale-[1.04]"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/55 via-transparent to-brand-deep/10" />

        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-brand-mint/95 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-deep backdrop-blur-sm">
          <MapPin className="size-3.5" />
          {code || location}
        </div>

        <CountryFlag country={country} className="absolute bottom-4 left-4" />

        <div className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-brand-white/95 text-brand-deep shadow-sm transition-transform duration-300 group-hover:rotate-6">
          <ArrowUpRight className="size-4" />
        </div>
      </div>

      <CardContent className="p-5">
        <div>
          <h3 className="line-clamp-1 text-xl font-semibold tracking-tight text-brand-white">
            {title}
          </h3>

          {destination && (
            <p className="mt-1 line-clamp-1 text-sm text-brand-mint">
              {destination}
            </p>
          )}
        </div>

        {(dateLabel || (!destination && details)) && (
          <div className="mt-4 flex items-center gap-2 text-sm text-brand-mint">
            <CalendarDays className="size-4 shrink-0" />
            <span className="line-clamp-1">{dateLabel || details}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {role && (
            <Badge className="border-0 bg-brand-yellow px-3 py-1 text-brand-deep hover:bg-brand-yellow">
              {role}
            </Badge>
          )}

          {memberRole && (
            <Badge className="border-0 bg-brand-mint/20 px-3 py-1 text-brand-white hover:bg-brand-mint/20">
              {memberRole === "OWNER" ? "Owner" : "Member"}
            </Badge>
          )}

          {visibility && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-mint">
              {visibility === "PUBLIC" ? (
                <Globe2 className="size-3.5" />
              ) : (
                <LockKeyhole className="size-3.5" />
              )}
              {visibility === "PUBLIC" ? "Public" : "Private"}
            </span>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              className="ml-auto grid size-9 place-items-center rounded-full text-[#f3b7b7] transition hover:bg-brand-coral/15 hover:text-brand-white"
              aria-label={`Delete ${title}`}
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
