import { useCallback, useEffect, useMemo, useState } from "react";
import {
  acceptInvitation,
  declineInvitation,
  getMyInvitations,
  type TripInvitation,
} from "@/api/invitations.api";
import { getFollowers, getFollowing } from "@/api/follows.api";
import { followUser } from "@/api/friends.api";
import { ApiError } from "@/api/http";
import type { UserSummary } from "@/types/user";

export function useNotifications() {
  const [invitations, setInvitations] = useState<TripInvitation[]>([]);
  const [followers, setFollowers] = useState<UserSummary[]>([]);
  const [following, setFollowing] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);

      try {
        const [inviteData, followerData, followingData] = await Promise.all([
          getMyInvitations(),
          getFollowers(),
          getFollowing(),
        ]);

        if (!active) return;

        setInvitations(inviteData);
        setFollowers(followerData);
        setFollowing(followingData);
        setError(null);
        setRequiresAuth(false);
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.isUnauthorized) {
          setRequiresAuth(true);
          setInvitations([]);
          setFollowers([]);
          setFollowing([]);
        } else {
          console.error(err);
          setError("Couldn't load notifications.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const pendingInvitations = useMemo(
    () => invitations.filter((invitation) => invitation.status === "PENDING"),
    [invitations]
  );

  const followBack = useMemo(() => {
    const followingIds = new Set(following.map((user) => user.id));
    return followers.filter((user) => !followingIds.has(user.id));
  }, [followers, following]);

  const count = pendingInvitations.length + followBack.length;

  const accept = useCallback(async (invitationId: number) => {
    await acceptInvitation(invitationId);
    setInvitations((current) =>
      current.map((invitation) =>
        invitation.id === invitationId
          ? { ...invitation, status: "ACCEPTED" }
          : invitation
      )
    );
  }, []);

  const decline = useCallback(async (invitationId: number) => {
    await declineInvitation(invitationId);
    setInvitations((current) =>
      current.map((invitation) =>
        invitation.id === invitationId
          ? { ...invitation, status: "DECLINED" }
          : invitation
      )
    );
  }, []);

  const followBackUser = useCallback(async (user: UserSummary) => {
    await followUser(user.id);
    setFollowing((current) =>
      current.some((item) => item.id === user.id) ? current : [user, ...current]
    );
  }, []);

  return {
    pendingInvitations,
    followBack,
    count,
    loading,
    error,
    requiresAuth,
    accept,
    decline,
    followBackUser,
    refetch,
  };
}
