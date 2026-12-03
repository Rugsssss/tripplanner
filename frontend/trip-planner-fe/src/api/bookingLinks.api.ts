import { apiGet } from "@/api/http";

export interface BookingLink {
  provider: string;
  category: string;
  url: string;
}

export function getBookingLinks(tripId: string): Promise<BookingLink[]> {
  return apiGet<BookingLink[]>(`/api/trips/${tripId}/booking-links`);
}
