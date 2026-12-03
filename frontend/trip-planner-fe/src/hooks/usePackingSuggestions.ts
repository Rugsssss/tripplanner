import { useEffect, useState } from "react";
import {
  getPackingSuggestions,
  type PackingResponse,
} from "@/api/weather.api";

export function usePackingSuggestions(
  latitude?: number,
  longitude?: number,
) {
  const [data, setData] =
    useState<PackingResponse | null>(null);

  // coordinates of the last finished lookup, so loading can be worked out
  // without setting state at the start of the effect
  const [loadedFor, setLoadedFor] =
    useState<string | null>(null);

  const coords =
    latitude == null || longitude == null
      ? null
      : `${latitude},${longitude}`;

  useEffect(() => {
    if (
      latitude == null ||
      longitude == null
    ) {
      return;
    }

    getPackingSuggestions(
      latitude,
      longitude,
    )
      .then((response) => {
            console.log("PACKING RESPONSE", response);
            setData(response);
        })
        .catch((error) => {
            console.error("PACKING ERROR", error);
        })
      .finally(() =>
        setLoadedFor(`${latitude},${longitude}`),
      );
  }, [latitude, longitude]);

  return {
    data,
    loading: coords !== null && loadedFor !== coords,
  };
}