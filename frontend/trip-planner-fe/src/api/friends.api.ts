import { apiGet, apiPost, apiDelete } from "./http";
import type { UserSummary } from "@/types/user";
import type { FriendActivity } from "@/types/friend";


export function getFollowing() {
  return apiGet<UserSummary[]>("/api/follows/following");
}

export function getFriendActivity() {
  return apiGet<FriendActivity[]>("/api/follows/activity");
}

export function followUser(userId: number) {
  return apiPost<UserSummary>(`/api/follows/${userId}`);
}

export function unfollowUser(userId: number) {
  return apiDelete<void>(`/api/follows/${userId}`);
}
