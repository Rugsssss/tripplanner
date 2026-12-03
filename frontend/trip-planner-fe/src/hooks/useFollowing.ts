import { useCallback, useEffect, useState } from "react";
import {
  getFollowing,
  followUser,
  unfollowUser,
} from "@/api/friends.api";
import { ApiError } from "@/api/http";
import type { UserSummary } from "@/types/user";


export function useFollowing() {
  const [following, setFollowing] = useState<UserSummary[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getFollowing();
        if (!active) return;
        setFollowing(data);
        setFollowingIds(new Set(data.map((u) => u.id)));
        setRequiresAuth(false);
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.isUnauthorized) {
          setRequiresAuth(true);
          setFollowing([]);
          setFollowingIds(new Set());
        } else {
          console.error(error);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  const follow = useCallback(async (user: UserSummary) => {
    setFollowingIds((prev) => new Set(prev).add(user.id));
    setFollowing((prev) =>
      prev.some((u) => u.id === user.id) ? prev : [user, ...prev]
    );
    try {
      await followUser(user.id);
    } catch (error) {
      // Roll back on failure.
      setFollowingIds((prev) => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
      setFollowing((prev) => prev.filter((u) => u.id !== user.id));
      throw error;
    }
  }, []);

  const followId = useCallback(async (userId: number) => {
    setFollowingIds((prev) => new Set(prev).add(userId));
    try {
      await followUser(userId);
    } catch (error) {
      setFollowingIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      throw error;
    }
  }, []);

  const unfollow = useCallback(
    async (userId: number) => {
      const previous = following;
      setFollowingIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setFollowing((prev) => prev.filter((u) => u.id !== userId));
      try {
        await unfollowUser(userId);
      } catch (error) {
        setFollowing(previous);
        setFollowingIds(new Set(previous.map((u) => u.id)));
        throw error;
      }
    },
    [following]
  );

  const isFollowing = useCallback(
    (userId: number) => followingIds.has(userId),
    [followingIds]
  );

  return {
    following,
    loading,
    requiresAuth,
    isFollowing,
    follow,
    followId,
    unfollow,
  };
}
