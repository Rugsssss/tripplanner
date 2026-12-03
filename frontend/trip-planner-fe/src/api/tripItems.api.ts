import type {
  CreateTripItemRequest,
  TripItem,
  UpdateTripItemRequest,
} from "@/types/tripItem";
import { apiDelete, apiGet, apiPost, apiPut } from "@/api/http";

export function getTripItems(tripId: string): Promise<TripItem[]> {
  return apiGet<TripItem[]>(`/api/trips/${tripId}/items`);
}

export function createTripItem(
  tripId: string,
  body: CreateTripItemRequest
): Promise<TripItem> {
  return apiPost<TripItem>(`/api/trips/${tripId}/items`, body);
}

export function updateTripItem(
  tripId: string,
  itemId: number,
  body: UpdateTripItemRequest
): Promise<TripItem> {
  return apiPut<TripItem>(`/api/trips/${tripId}/items/${itemId}`, body);
}

export function deleteTripItem(
  tripId: string,
  itemId: number
): Promise<void> {
  return apiDelete<void>(`/api/trips/${tripId}/items/${itemId}`);
}
