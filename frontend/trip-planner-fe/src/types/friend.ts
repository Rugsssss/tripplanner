// Mirrors the backend FriendActivityResponse DTO.
export interface FriendActivity {
  tripId: number;
  tripName: string;
  destination: string;
  ownerId: number;
  ownerName: string;
  startDate: string | null;
  endDate: string | null;
  durationDays: number | null;
}
