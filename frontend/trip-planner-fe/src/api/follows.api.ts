import { apiGet } from "./http";
import type { UserSummary } from "@/types/user";

export type FollowStats = {
  followers: number;
  following: number;
};

export function getFollowStats() {
  return apiGet<FollowStats>("/api/follows/stats");
}

export function getFollowers() {
  return apiGet<UserSummary[]>("/api/follows/followers");
}

export function getFollowing() {
  return apiGet<UserSummary[]>("/api/follows/following");
}
