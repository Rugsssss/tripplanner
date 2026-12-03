import type { ReactNode } from "react";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";

import { Link } from "react-router-dom";

import { useTripImage } from "@/hooks/useTripImage";
import { TRIP_HERO } from "@/utils/open-trip";

interface TripHeaderProps {
  title: string;
  subtitle: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  imageUrl?: string | null;
  /** Photo to show until the trip's own image resolves (from the clicked card). */
  heroImage?: string;
  backTo?: string;
  backLabel?: string;
  /** Optional controls shown on the right side of the title card. */
  actions?: ReactNode;
}

export default function TripHeader({
  title,
  subtitle,
  description,
  startDate,
  endDate,
  imageUrl,
  heroImage,
  backTo = "/my-trips",
  backLabel = "My trips",
  actions,
}: TripHeaderProps) {
  const image = useTripImage(subtitle, title, imageUrl);
  const imageSrc = image.src ?? heroImage;

  return (
    <section
      className="
        relative
        overflow-hidden
        rounded-[2rem]
        bg-brand-teal
        shadow-lg
      "
    >
      <div
        className="
          grid
          min-h-[300px]
          lg:grid-cols-[1.1fr_0.9fr]
        "
      >
        {/* Content */}
        <div
          className="
            relative
            z-10
            flex
            flex-col
            justify-between
            p-7
            sm:p-9
            lg:p-10
          "
        >
          <div className="flex items-start justify-between gap-3">
            <Link
              to={backTo}
              className="
                inline-flex
                w-fit
                items-center
                gap-2
                rounded-full
                bg-white/10
                px-4
                py-2
                text-sm
                font-medium
                text-brand-white
                transition
                hover:bg-white/15
              "
            >
              <ArrowLeft className="size-4" />
              {backLabel}
            </Link>

            {actions ? (
              <div className="flex shrink-0 items-center gap-2">{actions}</div>
            ) : null}
          </div>

          <div className="stagger mt-12">
            <p
              className="
                text-sm
                font-semibold
                uppercase
                tracking-[0.16em]
                text-brand-yellow
              "
            >
              Your trip
            </p>

            <h1
              className="
                mt-2
                max-w-3xl
                text-4xl
                font-semibold
                tracking-tight
                text-brand-white
                sm:text-5xl
                lg:text-6xl
              "
            >
              {title}
            </h1>

            <div
              className="
                mt-5
                flex
                flex-wrap
                gap-4
                text-sm
                text-brand-mint
              "
            >
              <span className="flex items-center gap-2">
                <MapPin className="size-4" />
                {subtitle}
              </span>

              {(startDate || endDate) && (
                <span className="flex items-center gap-2">
                  <CalendarDays className="size-4" />
                  {formatDateRange(startDate, endDate)}
                </span>
              )}
            </div>

            {description && (
              <p
                className="
                  mt-4
                  max-w-2xl
                  text-base
                  leading-7
                  text-brand-mint
                "
              >
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Image: a banner above the text on phones, beside it on desktop. */}
        <div
          data-trip-image
          style={{ viewTransitionName: TRIP_HERO }}
          className="
            relative
            order-first
            h-56
            overflow-hidden
            sm:h-72
            lg:order-none
            lg:h-auto
            lg:min-h-[300px]
          "
        >
          {imageSrc && (
            <img
              src={imageSrc}
              onError={image.onError}
              alt={subtitle}
              className="
              hero-zoom
              absolute
              inset-0
              h-full
              w-full
              object-cover
            "
            />
          )}

          <div
            className="
              absolute
              inset-0
              bg-gradient-to-t
              from-brand-teal
              via-brand-teal/10
              to-transparent
              lg:bg-gradient-to-r
              lg:via-brand-teal/20
            "
          />
        </div>
      </div>
    </section>
  );
}

function formatDateRange(start?: string, end?: string) {
  if (!start && !end) {
    return "Dates not set";
  }

  const formatter = new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (start && end) {
    return `${formatter.format(
      new Date(`${start}T00:00:00`),
    )} – ${formatter.format(new Date(`${end}T00:00:00`))}`;
  }

  return formatter.format(new Date(`${start || end}T00:00:00`));
}
