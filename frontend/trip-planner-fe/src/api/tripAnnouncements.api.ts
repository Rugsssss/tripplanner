import { apiDelete, apiGet, apiPost, apiPut } from "@/api/http";
import type {
  CreateTripAnnouncementCommentRequest,
  TripAnnouncementComment,
  TripAnnouncement,
  TripAnnouncementRequest,
} from "@/types/tripAnnouncement";

export function getTripAnnouncements(
  tripId: string,
): Promise<TripAnnouncement[]> {
  return apiGet<TripAnnouncement[]>(`/api/trips/${tripId}/announcements`);
}

export function createTripAnnouncement(
  tripId: string,
  body: TripAnnouncementRequest,
): Promise<TripAnnouncement> {
  return apiPost<TripAnnouncement>(`/api/trips/${tripId}/announcements`, body);
}

export function updateTripAnnouncement(
  tripId: string,
  announcementId: number,
  body: TripAnnouncementRequest,
): Promise<TripAnnouncement> {
  return apiPut<TripAnnouncement>(
    `/api/trips/${tripId}/announcements/${announcementId}`,
    body,
  );
}

export function deleteTripAnnouncement(
  tripId: string,
  announcementId: number,
): Promise<void> {
  return apiDelete<void>(
    `/api/trips/${tripId}/announcements/${announcementId}`,
  );
}

export function getTripAnnouncementComments(
  tripId: string,
  announcementId: number,
): Promise<TripAnnouncementComment[]> {
  return apiGet<TripAnnouncementComment[]>(
    `/api/trips/${tripId}/announcements/${announcementId}/comments`,
  );
}

export function createTripAnnouncementComment(
  tripId: string,
  announcementId: number,
  body: CreateTripAnnouncementCommentRequest,
): Promise<TripAnnouncementComment> {
  return apiPost<TripAnnouncementComment>(
    `/api/trips/${tripId}/announcements/${announcementId}/comments`,
    body,
  );
}
