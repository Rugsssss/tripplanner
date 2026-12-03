import type { TripVisibility } from "@/types/trip";
import type { UserSummary } from "@/types/user";

export interface TripBasics {
  destination: string;
  name: string;
  startDate: string;
  endDate: string;
  description?: string;
}

export interface TripDraft {
  basics: TripBasics;
  invitees: UserSummary[];
  visibility: TripVisibility;
}

export const emptyBasics: TripBasics = {
  destination: "",
  name: "",
  startDate: "",
  endDate: "",
  description: "",
};
