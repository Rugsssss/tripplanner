export interface TripItem {
  id: number;
  tripId: number;
  title: string;
  itemType: string;
  location: string | null;
  itemDate: string;
  itemTime: string | null;
  durationMinutes: number | null;
  notes: string | null;
  estimatedCost: number | null;
  bookingUrl?: string | null;
  createdAt: string;
}

export interface CreateTripItemRequest {
  title: string;
  itemType: string;
  location?: string;
  itemDate: string;
  itemTime?: string;
  durationMinutes?: number;
  notes?: string;
  estimatedCost?: number;
  bookingUrl?: string;
}

export type UpdateTripItemRequest = CreateTripItemRequest;
