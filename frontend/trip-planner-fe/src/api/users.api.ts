import { apiGet } from "./http";
import type { UserSummary } from "@/types/user";
import type { PublicProfile } from "@/types/user";


export function searchUsers(query = "", limit = 20) {
  return apiGet<UserSummary[]>("/api/users", {
    query: { q: query, limit },
  });
}

export function getUser(id: number) {
  return apiGet<UserSummary>(`/api/users/${id}`);
}

export function getPublicProfile(id: number) {
  return apiGet<PublicProfile>(`/api/users/${id}/profile`);
}
