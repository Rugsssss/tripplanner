
export interface UserSummary {
  id: number;
  name: string;
  email: string;
  handle: string;
}

export type UserRole = "USER" | "ADMIN";

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  avatar: string;
  role: UserRole;
}

export interface PublicProfile {
  id: number;
  name: string;
  avatar: string | null;
  createdAt: string;
  followers: number;
  following: number;
  publicTrips: PublicTripPreview[];
}

export interface PublicTripPreview {
  id: number;
  name: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  coverImageUrl: string | null;
  copyCount: number;
}
