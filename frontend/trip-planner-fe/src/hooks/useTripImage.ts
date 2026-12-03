import { useEffect, useState } from "react";

import { findPlacePhoto, getCachedPlacePhoto } from "@/api/placePhoto.api";
import { DEFAULT_TRIP_IMAGE, getTripImage } from "@/utils/trip-image";

/**
 * Image for a trip: its own cover if set, otherwise a photo of the
 * destination from Wikipedia, otherwise the built-in keyword/default images.
 * `src` is null while the lookup is in flight so cards don't flash a
 * placeholder photo first.
 */
export function useTripImage(
  destination?: string | null,
  title?: string | null,
  coverImageUrl?: string | null,
) {
  const place = destination?.trim() ?? "";
  const [found, setFound] = useState<{ place: string; src: string | null }>();
  const [broken, setBroken] = useState<string[]>([]);

  const cached = place ? getCachedPlacePhoto(place) : null;
  const needsLookup = !coverImageUrl && cached === undefined;

  useEffect(() => {
    if (!needsLookup) return;
    let live = true;
    findPlacePhoto(place)
      .catch(() => null)
      .then((src) => live && setFound({ place, src }));
    return () => {
      live = false;
    };
  }, [place, needsLookup]);

  const looked = found?.place === place ? found.src : undefined;
  const pending = needsLookup && looked === undefined;

  const src = [
    coverImageUrl,
    cached,
    looked,
    getTripImage(destination, title),
    DEFAULT_TRIP_IMAGE,
  ].find((candidate) => candidate && !broken.includes(candidate));

  return {
    src: pending ? null : (src ?? null),
    onError: () => src && setBroken((current) => [...current, src]),
  };
}
