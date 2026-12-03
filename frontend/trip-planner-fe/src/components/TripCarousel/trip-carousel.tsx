import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Globe2,
  LockKeyhole,
  MapPin,
  Plane,
  Trash2,
} from "lucide-react";

import { useTripImage } from "@/hooks/useTripImage";
import { openTrip } from "@/utils/open-trip";
import { useCountry } from "@/hooks/useCountry";
import { funFacts, type CountryFacts } from "@/api/country.api";
import CountryFlag from "@/components/CountryFlag/country-flag";
import type { Trip } from "@/types/trip";

const CARD_WIDTH = 300;
const EXPANDED_WIDTH = 520;
// Slots have a fixed height so an expanded card overlaps its neighbours
// instead of reflowing the row.
const SLOT_HEIGHT = 470;
const GAP = 24;
const EDGE_INSET = 16;
// A mouse has to rest on a card this long before it zooms, so sweeping the
// pointer across the row doesn't flash the page blur on every card it crosses.
const HOVER_INTENT_MS = 150;

// Every animated property here is transform or opacity so the browser can
// run it on the compositor; nothing animates width, height or shadow.
const EASE = "ease-out-expo";

interface TripCarouselProps {
  trips: Trip[];
  status: string;
  dateLabel: (trip: Trip) => string;
  onDelete: (trip: Trip) => void;
}

// Coverflow-style row: the centred card is full size, the rest recede.
// Hovering a card (mouse), tapping it (touch) or tabbing to it (keyboard)
// zooms a detailed version of it above a blurred backdrop. On touch, a
// second tap on the zoomed card opens the trip.
export default function TripCarousel({
  trips,
  status,
  dateLabel,
  onDelete,
}: TripCarouselProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [centered, setCentered] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);

  function handleScroll() {
    const el = scroller.current;
    if (!el) return;
    setCentered(Math.round(el.scrollLeft / (CARD_WIDTH + GAP)));
  }

  function scrollTo(index: number) {
    const clamped = Math.max(0, Math.min(trips.length - 1, index));
    scroller.current?.scrollTo({
      left: clamped * (CARD_WIDTH + GAP),
      behavior: "smooth",
    });
  }

  return (
    <div className="relative">
      {createPortal(
        <div
          aria-hidden
          onClick={() => setFocused(null)}
          className={`fixed inset-0 z-[60] bg-brand-deep/35 backdrop-blur-sm transition-[opacity,visibility] duration-300 ${
            focused === null ? "invisible opacity-0" : "visible opacity-100"
          }`}
        />,
        document.body,
      )}

      <div
        ref={scroller}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto py-20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          paddingInline: `max(1rem, calc(50% - ${CARD_WIDTH / 2}px))`,
        }}
      >
        {trips.map((trip, index) => (
          <CarouselCard
            key={trip.id}
            trip={trip}
            status={status}
            dateLabel={dateLabel(trip)}
            distance={Math.abs(index - centered)}
            focused={focused === trip.id}
            onFocusChange={(on) =>
              setFocused((current) =>
                on ? trip.id : current === trip.id ? null : current,
              )
            }
            onDelete={
              trip.viewerRole === "OWNER" ? () => onDelete(trip) : undefined
            }
          />
        ))}
      </div>

      {trips.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-3">
          <ArrowButton
            label="Previous trip"
            disabled={centered === 0}
            onClick={() => scrollTo(centered - 1)}
          >
            <ChevronLeft className="size-5" />
          </ArrowButton>

          <div className="flex gap-1.5">
            {trips.map((trip, index) => (
              <button
                key={trip.id}
                type="button"
                aria-label={`Go to ${trip.name}`}
                onClick={() => scrollTo(index)}
                className={`h-2 w-6 origin-left rounded-full transition-[transform,background-color] duration-300 ${
                  index === centered
                    ? "bg-brand-teal"
                    : "scale-x-[0.34] bg-brand-teal/25 hover:bg-brand-teal/50"
                }`}
              />
            ))}
          </div>

          <ArrowButton
            label="Next trip"
            disabled={centered === trips.length - 1}
            onClick={() => scrollTo(centered + 1)}
          >
            <ChevronRight className="size-5" />
          </ArrowButton>
        </div>
      )}
    </div>
  );
}

interface CardProps {
  trip: Trip;
  status: string;
  dateLabel: string;
  distance: number;
  focused: boolean;
  onFocusChange: (focused: boolean) => void;
  onDelete?: () => void;
}

function CarouselCard({
  trip,
  status,
  dateLabel,
  distance,
  focused,
  onFocusChange,
  onDelete,
}: CardProps) {
  const navigate = useNavigate();
  const slot = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const keyboardFocus = useRef(false);
  const [shift, setShift] = useState(0);
  const image = useTripImage(trip.destination, trip.name, trip.coverImageUrl);
  const country = useCountry(trip.destination);

  const open = (card: Element) => openTrip(navigate, trip, card, image.src);

  // The zoomed card grows around its slot's centre; nudge edge cards back
  // inside the carousel's visible area.
  function expand() {
    const el = slot.current;
    const bounds = el?.parentElement?.getBoundingClientRect();
    if (el && bounds) {
      const rect = el.getBoundingClientRect();
      const half =
        Math.min(EXPANDED_WIDTH, window.innerWidth - EDGE_INSET * 2) / 2;
      const centre = rect.left + rect.width / 2;
      setShift(
        Math.max(bounds.left + EDGE_INSET - (centre - half), 0) +
          Math.min(bounds.right - EDGE_INSET - (centre + half), 0),
      );
    }
    onFocusChange(true);
  }

  const scale = distance === 0 ? 1 : distance === 1 ? 0.9 : 0.82;

  return (
    <div
      ref={slot}
      className="relative shrink-0 snap-center"
      style={{ width: CARD_WIDTH, height: SLOT_HEIGHT }}
      // Hover only for real mice; touch gets tap-to-preview below.
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(hoverTimer.current);
        hoverTimer.current = window.setTimeout(expand, HOVER_INTENT_MS);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(hoverTimer.current);
        onFocusChange(false);
      }}
    >
      {/* Compact card: always in the row. */}
      <article
        tabIndex={0}
        role="button"
        aria-label={`Preview ${trip.name}`}
        aria-expanded={focused}
        onClick={expand}
        onKeyDown={(event) =>
          event.key === "Enter" && open(event.currentTarget)
        }
        onFocus={(event) => {
          keyboardFocus.current = event.currentTarget.matches(":focus-visible");
          if (keyboardFocus.current) expand();
        }}
        onBlur={() => keyboardFocus.current && onFocusChange(false)}
        style={{
          width: CARD_WIDTH,
          transform: `translate(-50%, -50%) scale(${scale})`,
          opacity: distance < 2 ? 1 : 0.7,
        }}
        className={`absolute left-1/2 top-1/2 cursor-pointer overflow-hidden rounded-[1.75rem] bg-brand-white text-brand-deep shadow-lg outline-none transition-[transform,opacity] duration-300 ${EASE} focus-visible:ring-4 focus-visible:ring-brand-yellow`}
      >
        <CardImage
          src={image.src}
          alt={trip.destination || trip.name}
          status={status}
          className="h-[225px]"
          country={country}
          onError={image.onError}
        />
        <div className="p-5">
          <CardTitle trip={trip} />
          <CardStats trip={trip} dateLabel={dateLabel} />
          <CardFooter trip={trip} />
        </div>
      </article>

      {/* Zoomed card: same slot, larger layout, faded/scaled in. */}
      <article
        aria-hidden={!focused}
        onClick={(event) => open(event.currentTarget)}
        style={{
          width: `min(${EXPANDED_WIDTH}px, calc(100vw - ${EDGE_INSET * 2}px))`,
          transform: `translate(calc(-50% + ${shift}px), -50%) scale(${focused ? 1 : 0.6})`,
        }}
        className={`absolute left-1/2 top-1/2 z-[70] cursor-pointer overflow-hidden rounded-[1.75rem] bg-brand-white text-brand-deep shadow-2xl transition-[transform,opacity] duration-300 ${EASE} ${
          focused ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <CardImage
          src={image.src}
          alt=""
          status={status}
          className="h-[250px]"
          country={country}
          showFacts
          onError={image.onError}
        />
        <div className="p-6">
          <CardTitle trip={trip} />
          <p className="mt-4 text-sm font-semibold">Description</p>
          <p className="mt-1 line-clamp-4 text-sm leading-6 text-brand-ink">
            {trip.description || "No description yet."}
          </p>
          <CardStats trip={trip} dateLabel={dateLabel} />
          <CardFooter trip={trip} onDelete={onDelete} hint />
        </div>
      </article>
    </div>
  );
}

function CardImage({
  src,
  alt,
  status,
  className,
  country,
  showFacts = false,
  onError,
}: {
  src: string | null;
  alt: string;
  status: string;
  className: string;
  country: CountryFacts | null;
  showFacts?: boolean;
  onError: () => void;
}) {
  const facts = showFacts && country ? funFacts(country).slice(0, 3) : [];

  return (
    <div
      data-trip-image
      className={`relative overflow-hidden bg-brand-deep ${className}`}
    >
      {src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={onError}
          className="h-full w-full object-cover animate-in fade-in"
        />
      )}
      <span className="absolute left-4 top-4 rounded-full bg-brand-yellow px-3 py-1 text-xs font-semibold text-brand-deep">
        {status}
      </span>
      <CountryFlag country={country} className="absolute right-4 top-4" />

      {facts.length > 0 && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-deep/90 via-brand-deep/60 to-transparent px-5 pb-4 pt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-yellow">
            Did you know?
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {facts.map((fact) => (
              <li
                key={fact}
                className="rounded-full bg-brand-white/20 px-2.5 py-1 text-xs font-medium text-brand-white"
              >
                {fact}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function CardTitle({ trip }: { trip: Trip }) {
  return (
    <>
      <h3 className="line-clamp-1 text-xl font-semibold tracking-tight">
        {trip.name}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-brand-ink">
        <MapPin className="size-3.5 shrink-0" />
        <span className="line-clamp-1">
          {trip.destination || "Destination"}
        </span>
      </p>
    </>
  );
}

function CardStats({ trip, dateLabel }: { trip: Trip; dateLabel: string }) {
  const days = tripLength(trip.startDate, trip.endDate);

  return (
    <div className="mt-4 grid grid-cols-3 border-y border-brand-teal/10 py-3 text-center">
      <Stat label="Dates" value={dateLabel} />
      <Stat label="Days" value={days ?? "—"} />
      <Stat
        label="Access"
        value={
          <span className="inline-flex items-center gap-1">
            {trip.visibility === "PUBLIC" ? (
              <Globe2 className="size-3.5" />
            ) : (
              <LockKeyhole className="size-3.5" />
            )}
            {trip.visibility === "PUBLIC" ? "Public" : "Private"}
          </span>
        }
      />
    </div>
  );
}

function CardFooter({
  trip,
  onDelete,
  hint = false,
}: {
  trip: Trip;
  onDelete?: () => void;
  hint?: boolean;
}) {
  return (
    <div className="mt-4 flex items-center justify-between">
      <div>
        <p className="text-xs text-brand-ink/70">
          {hint ? "Tap to open · Your role" : "Your role"}
        </p>
        <p className="text-lg font-semibold">
          {trip.viewerRole === "OWNER" ? "Owner" : "Member"}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {onDelete && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${trip.name}`}
            className="grid size-10 place-items-center rounded-full text-brand-danger transition-colors hover:bg-brand-coral/10"
          >
            <Trash2 className="size-4" />
          </button>
        )}
        <span className="grid size-12 place-items-center rounded-full bg-brand-deep text-brand-white">
          <Plane className="size-5" />
        </span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0 px-1">
      <p className="text-xs text-brand-ink/70">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-brand-teal">
        {value}
      </p>
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full bg-brand-teal text-brand-white transition-[transform,background-color,opacity] duration-200 hover:bg-brand-deep active:scale-95 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function tripLength(start?: string, end?: string) {
  if (!start || !end) return null;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Number.isNaN(ms) ? null : Math.round(ms / 86_400_000) + 1;
}
