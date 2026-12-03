import { useEffect, useState } from "react";
import { getBookingLinks, type BookingLink } from "@/api/bookingLinks.api";

// Loads the flight, stay and activity search links for a trip.
// Pass the destination too so the links reload after the trip is edited.
export function useBookingLinks(tripId: string, destination?: string) {
  const [links, setLinks] = useState<BookingLink[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getBookingLinks(tripId);
        if (!cancelled) setLinks(data);
      } catch {
        // The card just stays hidden if the links can't be loaded.
        if (!cancelled) setLinks([]);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [tripId, destination]);

  return { links };
}
