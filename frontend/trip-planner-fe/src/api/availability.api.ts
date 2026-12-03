import { apiDelete, apiGet, apiPost, apiPut } from "@/api/http";
import type {
  Availability,
  AvailabilityOverlap,
  CreateAvailabilityRequest,
  UpdateAvailabilityRequest,
} from "@/types/availability";

export function getTripAvailability(
  tripId: string
): Promise<Availability[]> {
  return apiGet<Availability[]>(`/api/availability/trips/${tripId}`);
}

export function getTripOverlaps(
  tripId: string
): Promise<AvailabilityOverlap[]> {
  return apiGet<AvailabilityOverlap[]>(
    `/api/availability/trips/${tripId}/overlaps`
  );
}

export function createAvailability(
  tripId: string,
  body: CreateAvailabilityRequest
): Promise<Availability> {
  return apiPost<Availability>(`/api/availability/trips/${tripId}`, body);
}

export function updateAvailability(
  availabilityId: number,
  body: UpdateAvailabilityRequest
): Promise<Availability> {
  return apiPut<Availability>(`/api/availability/${availabilityId}`, body);
}

export function deleteAvailability(availabilityId: number): Promise<void> {
  return apiDelete<void>(`/api/availability/${availabilityId}`);
}
