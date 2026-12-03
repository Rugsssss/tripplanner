import { useEffect, useState } from "react";
import {
  getFollowers,
  getFollowing,
  getFollowStats,
} from "@/api/follows.api";
import type { UserSummary } from "@/types/user";

export type FollowStats = {
  followers: number;
  following: number;
};

export function useFollows() {
  const [followersCount, setFollowersCount] =
    useState(0);

  const [followingCount, setFollowingCount] =
    useState(0);

  const [followers, setFollowers] =
    useState<UserSummary[]>([]);

  const [following, setFollowing] =
    useState<UserSummary[]>([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    async function load() {
      try {
        const stats =
          await getFollowStats();

        setFollowersCount(
          stats.followers
        );

        setFollowingCount(
          stats.following
        );

        const followersList =
          await getFollowers();

        const followingList =
          await getFollowing();

        setFollowers(followersList);

        setFollowing(followingList);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return {
    followersCount,
    followingCount,
    followers,
    following,
    loading,
  };
}