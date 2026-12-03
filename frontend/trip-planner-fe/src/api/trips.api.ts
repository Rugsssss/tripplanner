import { apiDelete, apiGet, apiPost, apiPut } from "./http";
import type {
  CopyTripPayload,
  CreateTripPayload,
  Trip,
  TripMember,
  TripVisibility,
  UpdateTripPayload,
} from "@/types/trip";

export function getTrips() {
  return apiGet<Trip[]>("/api/trips/me");
}

export function getPublicTrips() {
  return apiGet<Trip[]>("/api/trips/public");
}

export function getTrip(id: string) {
  return apiGet<Trip>(`/api/trips/${id}`);
}

export function createTrip(payload: CreateTripPayload) {
  return apiPost<Trip>("/api/trips", payload);
}

export function updateTrip(tripId: number, payload: UpdateTripPayload) {
  return apiPut<Trip>(`/api/trips/${tripId}`, payload);
}

export function updateTripVisibility(
  tripId: number,
  visibility: TripVisibility
) {
  return apiPut<Trip>(`/api/trips/${tripId}/visibility`, {
    visibility,
  });
}

export function copyPublicTrip(
  tripId: number,
  payload: CopyTripPayload
) {
  return apiPost<Trip>(`/api/trips/${tripId}/copy`, payload);
}

export function deleteTrip(tripId: number) {
  return apiDelete<void>(`/api/trips/${tripId}`);
}

export function getTripMembers(tripId: string) {
  return apiGet<TripMember[]>(`/api/trips/${tripId}/members`);
}
