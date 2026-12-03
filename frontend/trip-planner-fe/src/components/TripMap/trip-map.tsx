import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  CalendarDays,
  Clock3,
  DollarSign,
  MapPin,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTripItems } from "@/hooks/useTripItems";
import { useTripMembers } from "@/hooks/useTripMembers";
import { useGeocodedPlaces, type PlaceQuery } from "@/hooks/useGeocodedPlaces";
import type { Coordinates } from "@/api/geocoding.api";
import type { TripItem } from "@/types/tripItem";

interface TripMapProps {
  tripId: string;
  destination: string;
  compact?: boolean;
  showMembers?: boolean;
}

const DESTINATION_KEY = "destination";

interface Pin {
  number: number;
  item: TripItem;
  position: Coordinates;
}

function numberedIcon(number: number, active = false): L.DivIcon {
  const background = active ? "#f9bc60" : "#004643";
  const foreground = active ? "#001e1d" : "#fffffe";

  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;border:4px solid #fffffe;background:${background};color:${foreground};font-size:12px;font-weight:700;box-shadow:0 8px 20px rgba(0,30,29,.22)">${number}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
    tooltipAnchor: [0, -17],
  });
}

function FitToPins({ points }: { points: Coordinates[] }) {
  const map = useMap();
  const signature = JSON.stringify(points);

  useEffect(() => {
    const latLngs: [number, number][] = JSON.parse(signature).map(
      (point: Coordinates) => [point.lat, point.lng]
    );

    if (latLngs.length === 1) {
      map.setView(latLngs[0], 13, { animate: false });
    } else if (latLngs.length > 1) {
      map.fitBounds(latLngs, {
        padding: [45, 45],
        maxZoom: 15,
        animate: false,
      });
    }
  }, [map, signature]);

  return null;
}

export default function TripMap({
  tripId,
  destination,
  compact = false,
  showMembers = true,
}: TripMapProps) {
  const { items, loading: itemsLoading, error } = useTripItems(tripId);
  const { members } = useTripMembers(tripId, showMembers);
  const markerRefs = useRef<Record<number, L.Marker | null>>({});
  const mapRef = useRef<L.Map | null>(null);

  const located = items.filter((item) => item.location?.trim());

  const places: PlaceQuery[] = [
    ...(destination.trim()
      ? [{ key: DESTINATION_KEY, queries: [destination] }]
      : []),
    ...located.map((item) => ({
      key: String(item.id),
      queries: destination.trim()
        ? [`${item.location}, ${destination}`, item.location!]
        : [item.location!],
    })),
  ];

  const { results, loading: geocoding } = useGeocodedPlaces(
    itemsLoading ? [] : places
  );

  const pins: Pin[] = [];
  for (const item of located) {
    const position = results[String(item.id)];
    if (position) {
      pins.push({
        number: pins.length + 1,
        item,
        position,
      });
    }
  }

  const destinationPoint = results[DESTINATION_KEY] ?? null;
  const unplaced = located.filter((item) => results[String(item.id)] === null);
  const withoutLocation = items.filter((item) => !item.location?.trim());

  const framePoints =
    pins.length > 0
      ? pins.map((pin) => pin.position)
      : destinationPoint
        ? [destinationPoint]
        : [];

  const initialCentre = framePoints[0];

  function focusPin(pin: Pin) {
    mapRef.current?.flyTo([pin.position.lat, pin.position.lng], 15);
    markerRefs.current[pin.item.id]?.openPopup();
  }

  const mapHeight = compact ? "h-[330px]" : "h-[620px]";

  function renderMap() {
    if (itemsLoading || (!initialCentre && geocoding)) {
      return <Skeleton className={`${mapHeight} w-full rounded-3xl`} />;
    }

    if (!initialCentre) {
      return (
        <div
          className={`${mapHeight} flex items-center justify-center rounded-3xl border border-dashed border-brand-teal/20 bg-brand-white/35 p-6 text-center text-sm text-brand-ink`}
        >
          {destination.trim()
            ? `Couldn't place ${destination} on the map yet.`
            : "Add a destination or activity location to start building the map."}
        </div>
      );
    }

    return (
      <div className={`${mapHeight} isolate overflow-hidden rounded-3xl border border-brand-teal/10 shadow-sm`}>
        <MapContainer
          ref={mapRef}
          center={[initialCentre.lat, initialCentre.lng]}
          zoom={12}
          scrollWheelZoom={!compact}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitToPins points={framePoints} />

          {pins.length > 1 && (
            <Polyline
              positions={pins.map((pin) => [pin.position.lat, pin.position.lng])}
              pathOptions={{
                color: "#004643",
                weight: 3,
                dashArray: "7 9",
                opacity: 0.8,
              }}
            />
          )}

          {pins.map((pin, index) => (
            <Marker
              key={pin.item.id}
              position={[pin.position.lat, pin.position.lng]}
              icon={numberedIcon(pin.number, index === 0)}
              ref={(marker) => {
                markerRefs.current[pin.item.id] = marker;
              }}
            >
              <Tooltip direction="top" offset={[0, -14]} opacity={0.96}>
                <div className="min-w-[180px]">
                  <strong>{pin.item.title}</strong>
                  <div>{formatWhen(pin.item)}</div>
                </div>
              </Tooltip>

              <Popup minWidth={250}>
                <div className="space-y-3 p-1 text-brand-deep">
                  <div>
                    <p className="!m-0 text-base font-semibold">{pin.item.title}</p>
                    <p className="!mt-1 !mb-0 text-xs text-slate-500">
                      {pin.item.itemType}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="!m-0 flex items-center gap-2">
                      <CalendarDays className="size-3.5" /> {formatDate(pin.item.itemDate)}
                    </p>
                    {pin.item.itemTime && (
                      <p className="!m-0 flex items-center gap-2">
                        <Clock3 className="size-3.5" /> {formatTime(pin.item.itemTime)}
                        {pin.item.durationMinutes
                          ? ` · ${formatDuration(pin.item.durationMinutes)}`
                          : ""}
                      </p>
                    )}
                    {pin.item.location && (
                      <p className="!m-0 flex items-center gap-2">
                        <MapPin className="size-3.5" /> {pin.item.location}
                      </p>
                    )}
                    {pin.item.estimatedCost != null && (
                      <p className="!m-0 flex items-center gap-2">
                        <DollarSign className="size-3.5" />
                        {Number(pin.item.estimatedCost).toFixed(2)} estimated
                      </p>
                    )}
                  </div>

                  {members.length > 0 && (
                    <div className="border-t border-slate-200 pt-2">
                      <p className="!m-0 flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <Users className="size-3.5" /> Trip group
                      </p>
                      <p className="!mt-1 !mb-0 text-xs text-slate-500">
                        {members.map((member) => member.userName).join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6 rounded-3xl bg-brand-coral/10 p-6 text-sm text-brand-danger">
        {error}
      </div>
    );
  }

  if (compact) return renderMap();

  return (
    <section className="mt-8">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-teal">
          Trip geography
        </p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight text-brand-deep">
          Map
        </h2>
        <p className="mt-1 text-sm text-brand-ink">
          Every activity with a location appears here in itinerary order.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {renderMap()}

        <aside className="rounded-3xl bg-brand-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-brand-deep">Places</h3>
              <p className="mt-1 text-xs text-brand-ink">
                {pins.length} mapped · {items.length} activities
              </p>
            </div>
            {geocoding && !itemsLoading && (
              <span className="text-xs text-brand-teal">Finding places…</span>
            )}
          </div>

          {!itemsLoading && items.length === 0 && (
            <p className="mt-5 text-sm text-brand-ink">
              No activities yet. Add some in the Itinerary tab to see them here.
            </p>
          )}

          <ol className="mt-4 space-y-2">
            {pins.map((pin, index) => (
              <li key={pin.item.id}>
                <button
                  type="button"
                  onClick={() => focusPin(pin)}
                  className="flex w-full items-start gap-3 rounded-2xl p-3 text-left transition hover:bg-brand-mint/20"
                >
                  <span
                    className={
                      index === 0
                        ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-xs font-bold text-brand-deep"
                        : "flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-teal text-xs font-bold text-brand-white"
                    }
                  >
                    {pin.number}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-brand-deep">
                      {pin.item.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-brand-ink">
                      {formatWhen(pin.item)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-brand-ink/70">
                      {pin.item.location}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          {(unplaced.length > 0 || withoutLocation.length > 0) && (
            <div className="mt-5 border-t border-brand-teal/10 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-teal">
                Not on the map
              </p>
              <ul className="mt-2 space-y-2 text-sm">
                {unplaced.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-brand-deep">{item.title}</span>
                    <Badge variant="outline">Location not found</Badge>
                  </li>
                ))}
                {withoutLocation.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-brand-deep">{item.title}</span>
                    <Badge variant="outline">No location</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

function formatWhen(item: TripItem) {
  const date = formatDate(item.itemDate);
  return item.itemTime ? `${date} · ${formatTime(item.itemTime)}` : date;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}
