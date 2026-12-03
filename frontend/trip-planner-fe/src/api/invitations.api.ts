import { apiGet, apiPost } from "./http";

export interface TripInvitation {
  id: number;
  tripId: number;
  tripName: string;
  inviterId: number;
  inviterName: string;
  inviteeId: number;
  inviteeName: string;
  inviteeEmail: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  respondedAt: string | null;
}

export function inviteToTrip(tripId: number, inviteeUserId: number) {
  return apiPost<TripInvitation>(`/api/invitations/trips/${tripId}`, {
    inviteeUserId,
  });
}

export function getMyInvitations() {
  return apiGet<TripInvitation[]>("/api/invitations/me");
}

export function acceptInvitation(invitationId: number) {
  return apiPost<TripInvitation>(`/api/invitations/${invitationId}/accept`);
}

export function declineInvitation(invitationId: number) {
  return apiPost<TripInvitation>(`/api/invitations/${invitationId}/decline`);
}
