import { apiGet } from "@/api/http";

export interface ProfileStats {
  totalTrips: number;
  completedTrips: number;
  upcomingTrips: number;
  activeTrips: number;
  destinations: number;
  daysTravelled: number;
  weekdaysTravelled: number;
  weekendDaysTravelled: number;
  mondayDays: number;
  fridayDays: number;
  favouriteTravelDay: string;
}

export function getProfileStats(): Promise<ProfileStats> {
  return apiGet("/api/profile/stats");
}
