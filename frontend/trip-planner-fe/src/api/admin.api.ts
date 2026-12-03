import { apiDelete, apiGet, apiPost, apiPut } from "@/api/http";
import type { Trip } from "@/types/trip";

export interface AdminTemplatePayload {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  description?: string;
  coverImageUrl?: string;
  published: boolean;
  featured: boolean;
}

export function getAdminTemplates() {
  return apiGet<Trip[]>("/api/admin/templates");
}

export function createAdminTemplate(payload: AdminTemplatePayload) {
  return apiPost<Trip>("/api/admin/templates", payload);
}

export function updateAdminTemplate(
  tripId: number,
  payload: AdminTemplatePayload
) {
  return apiPut<Trip>(`/api/admin/templates/${tripId}`, payload);
}

export function deleteAdminTemplate(tripId: number) {
  return apiDelete<void>(`/api/admin/templates/${tripId}`);
}
