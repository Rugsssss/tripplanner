import { useState } from "react";
import {
  BedDouble,
  CircleCheck,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  ShoppingBag,
  Ticket,
  TrainFront,
  Trees,
  TriangleAlert,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { AiSuggestedItem } from "@/api/ai.api";
import { formatMoney, type MapStatus } from "./ai-utils";

export function MapBadge({ status }: { status: MapStatus }) {
  if (status === "checking") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-brand-ink/70">
        <Loader2 className="size-3 animate-spin" />
        Checking map
      </span>
    );
  }

  if (status === "found") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-teal">
        <CircleCheck className="size-3.5" />
        On the map
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-coral/10 px-2 py-0.5 text-xs font-medium text-brand-danger">
      <TriangleAlert className="size-3.5" />
      Not found on the map, double-check it exists
    </span>
  );
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Attraction: Landmark,
  "Food & Drink": UtensilsCrossed,
  Transport: TrainFront,
  Accommodation: BedDouble,
  Shopping: ShoppingBag,
  Outdoor: Trees,
  Activity: Ticket,
};

/** Photo of the place, a shimmer while loading, or its category's icon. */
export function PlaceThumb({
  src,
  itemType,
}: {
  src: string | null | undefined;
  itemType: string;
}) {
  const [broken, setBroken] = useState(false);
  const Icon = CATEGORY_ICONS[itemType] ?? MapPin;
  const box = "size-20 shrink-0 overflow-hidden rounded-xl sm:size-24";

  if (src === undefined) {
    return (
      <div aria-hidden className={`${box} animate-pulse bg-brand-mint/40`} />
    );
  }

  if (!src || broken) {
    return (
      <div
        aria-hidden
        className={`${box} grid place-items-center bg-brand-mint/35 text-brand-teal`}
      >
        <Icon className="size-7" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className={`${box} object-cover animate-in fade-in duration-500`}
    />
  );
}

/** Photo, title, type, place, cost and notes for one suggestion. */
export function SuggestionDetails({
  item,
  currency,
  status,
  photo,
}: {
  item: AiSuggestedItem;
  currency: string;
  status: MapStatus;
  /** URL, null for no photo, undefined while loading. */
  photo: string | null | undefined;
}) {
  return (
    <div className="flex min-w-0 flex-1 gap-4">
      <PlaceThumb src={photo} itemType={item.itemType} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-semibold text-brand-deep">{item.title}</p>
          <span className="rounded-full bg-brand-mint/50 px-2 py-0.5 text-xs font-medium text-brand-teal">
            {item.itemType}
          </span>
          {item.estimatedCost != null && (
            <span className="text-sm font-semibold text-brand-teal">
              {item.estimatedCost === 0
                ? "Free"
                : `~${formatMoney(item.estimatedCost, currency)} per person`}
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-ink">
          {item.itemTime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {item.itemTime.slice(0, 5)}
              {item.durationMinutes
                ? ` · ${formatDuration(item.durationMinutes)}`
                : ""}
            </span>
          )}
          {item.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{item.location}</span>
            </span>
          )}
        </div>

        {item.notes && (
          <p className="mt-1.5 text-sm leading-6 text-brand-ink/85">
            {item.notes}
          </p>
        )}

        <div className="mt-1.5">
          <MapBadge status={status} />
        </div>
      </div>
    </div>
  );
}

export function PhotoCredit() {
  return (
    <p className="mt-4 text-xs text-brand-ink/60">
      Photos from{" "}
      <a
        href="https://commons.wikimedia.org/"
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-brand-teal"
      >
        Wikipedia / Wikimedia Commons
      </a>
      . Each photo's author and licence are listed on Wikimedia Commons.
    </p>
  );
}

/** Pill-style single choice, e.g. Relaxed / Balanced / Packed. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-brand-deep">
        {label}
      </legend>
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-brand-mint/35 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
              value === option.value
                ? "bg-brand-teal text-brand-white shadow-sm"
                : "text-brand-ink hover:bg-brand-white/70"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SectionCard({
  icon,
  title,
  description,
  children,
  className = "",
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-3xl bg-brand-white p-6 shadow-sm sm:p-7 ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-yellow text-brand-deep">
          {icon}
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-brand-deep">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-brand-ink">{description}</p>
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mt-4 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm text-brand-danger"
    >
      {message}
    </p>
  );
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
