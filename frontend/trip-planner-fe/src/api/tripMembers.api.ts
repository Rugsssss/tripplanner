import { apiDelete } from "@/api/http";

export function removeTripMember(
  tripId: string,
  userId: number
): Promise<void> {
  return apiDelete<void>(`/api/trips/${tripId}/members/${userId}`);
}
