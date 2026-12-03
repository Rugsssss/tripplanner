package com.example.tripplanner.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.tripplanner.dto.FriendActivityResponse;
import com.example.tripplanner.dto.UserSummaryResponse;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Follow;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import com.example.tripplanner.dto.FollowStatsResponse;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;

@Service
public class FollowService {

    private final FollowRepository followRepository;
    private final UserAccountRepository userAccountRepository;
    private final TripMemberRepository tripMemberRepository;

    public FollowService(
            FollowRepository followRepository,
            UserAccountRepository userAccountRepository,
            TripMemberRepository tripMemberRepository) {
        this.followRepository = followRepository;
        this.userAccountRepository = userAccountRepository;
        this.tripMemberRepository = tripMemberRepository;
    }

    public List<UserSummaryResponse> getFollowing(String followerEmail) {
        UserAccount follower = requireUserByEmail(followerEmail);
        return followRepository.findFollowedUsers(follower.getId())
                .stream()
                .map(UserSummaryResponse::from)
                .toList();
    }

    public List<UserSummaryResponse> getFollowers(String userEmail) {
        UserAccount user = requireUserByEmail(userEmail);

        return followRepository
                .findFollowers(user.getId())
                .stream()
                .map(UserSummaryResponse::from)
                .toList();
    }

    public FollowStatsResponse getStats(String userEmail) {
        UserAccount user = requireUserByEmail(userEmail);

        long followers = followRepository.countByFollowingId(user.getId());
        long following = followRepository.countByFollowerId(user.getId());

        return new FollowStatsResponse(
                followers,
                following);
    }

    @Transactional
    public UserSummaryResponse follow(String followerEmail, Long followingId) {
        UserAccount follower = requireUserByEmail(followerEmail);

        if (follower.getId().equals(followingId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "You cannot follow yourself");
        }

        UserAccount following = userAccountRepository.findById(followingId)
                .orElseThrow(() -> new UserNotFoundException(followingId));

        if (!followRepository.existsByFollowerIdAndFollowingId(
                follower.getId(), following.getId())) {
            Follow follow = new Follow();
            follow.setFollower(follower);
            follow.setFollowing(following);
            followRepository.save(follow);
        }

        return UserSummaryResponse.from(following);
    }

    @Transactional
    public void unfollow(String followerEmail, Long followingId) {
        UserAccount follower = requireUserByEmail(followerEmail);
        followRepository.deleteByFollowerIdAndFollowingId(
                follower.getId(), followingId);
    }

    public List<FriendActivityResponse> getFriendActivity(String followerEmail) {
        UserAccount follower = requireUserByEmail(followerEmail);

        List<Long> followedIds = followRepository.findFollowedUsers(follower.getId())
                .stream()
                .map(UserAccount::getId)
                .toList();

        if (followedIds.isEmpty()) {
            return List.of();
        }

        return tripMemberRepository
                .findByUserIdInAndRoleOrderByJoinedAtDesc(followedIds, TripMemberRole.OWNER)
                .stream()
                .filter(ownerMembership -> !Boolean.TRUE.equals(ownerMembership.getTrip().getTemplate()))
                .filter(ownerMembership -> isVisibleToFollower(ownerMembership, follower.getId()))
                .map(this::toActivity)
                .toList();
    }

    private boolean isVisibleToFollower(TripMember ownerMembership, Long followerId) {
        if (TripVisibility.orDefault(ownerMembership.getTrip().getVisibility()) == TripVisibility.PUBLIC) {
            return true;
        }

        return tripMemberRepository.existsByTripIdAndUserId(
                ownerMembership.getTrip().getId(),
                followerId);
    }

    private FriendActivityResponse toActivity(TripMember ownerMembership) {
        return FriendActivityResponse.of(
                ownerMembership.getTrip(),
                ownerMembership.getUser());
    }

    private UserAccount requireUserByEmail(String email) {
        return userAccountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(email));
    }
}
