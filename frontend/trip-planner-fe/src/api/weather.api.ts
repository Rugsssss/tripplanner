import { apiGet } from "./http";

export interface PackingResponse {
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  suggestedItems: string[];
  alerts: string[];
}

export async function getPackingSuggestions(
  latitude: number,
  longitude: number,
): Promise<PackingResponse> {
  return apiGet<PackingResponse>(
    `/api/packing?latitude=${latitude}&longitude=${longitude}`,
  );
}