import { useEffect, useState } from "react";

import { findCountry, type CountryFacts } from "@/api/country.api";

/** The country a destination is in, or null until (or unless) it's known. */
export function useCountry(destination?: string | null) {
  const place = destination?.trim() ?? "";
  const [found, setFound] = useState<{
    place: string;
    country: CountryFacts | null;
  }>();

  useEffect(() => {
    if (!place) return;
    let live = true;
    findCountry(place)
      .catch(() => null)
      .then((country) => live && setFound({ place, country }));
    return () => {
      live = false;
    };
  }, [place]);

  return found?.place === place ? found.country : null;
}
