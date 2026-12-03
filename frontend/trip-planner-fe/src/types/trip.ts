export type TripVisibility = "PRIVATE" | "PUBLIC";
export type TripMemberRole = "OWNER" | "MEMBER";

export interface Trip {
  id: number;
  name: string;
  destination: string;
  description: string | null;
  startDate: string | undefined;
  endDate: string | undefined;
  coverImageUrl: string | null;
  createdAt: string | null;
  visibility: TripVisibility;
  featured: boolean;
  copyCount: number;
  viewerRole: TripMemberRole | null;
  template: boolean;
  published: boolean;
  // true once endDate has passed; the trip is then read-only
  ended: boolean;
}

export interface TripMember {
  id: number;
  tripId: number;
  userId: number;
  userName: string;
  userEmail: string;
  role: TripMemberRole;
  joinedAt: string;
}

export interface CreateTripPayload {
  name: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  coverImageUrl?: string;
  visibility?: TripVisibility;
}

export interface UpdateTripPayload {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  visibility: TripVisibility;
}

export interface CopyTripPayload {
  name: string;
  startDate: string;
}
