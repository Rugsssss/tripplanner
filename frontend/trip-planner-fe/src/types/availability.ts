export interface Availability {
  id: number;
  tripId: number;
  userId: number;
  userName: string;
  userEmail: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface AvailabilityOverlap {
  date: string;
  startTime: string;
  endTime: string;
  availableUserIds: number[];
  availableCount: number;
  totalMembers: number;
}

export interface CreateAvailabilityRequest {
  date: string;
  startTime: string;
  endTime: string;
}

export type UpdateAvailabilityRequest = CreateAvailabilityRequest;
