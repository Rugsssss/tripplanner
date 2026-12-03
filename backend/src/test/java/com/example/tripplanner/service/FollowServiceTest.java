package com.example.tripplanner.service;

import com.example.tripplanner.dto.FollowStatsResponse;
import com.example.tripplanner.dto.FriendActivityResponse;
import com.example.tripplanner.dto.UserSummaryResponse;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Follow;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FollowServiceTest {

    @Mock
    private FollowRepository followRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @InjectMocks
    private FollowService followService;

    @Test
    void getFollowing_whenFollowingUsersExist_returnsUsers() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount followedUser = user(
                2L,
                "Mia",
                "mia@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .findFollowedUsers(1L))
                .thenReturn(List.of(followedUser));

        List<UserSummaryResponse> result = followService.getFollowing(
                "kyle@test.com");

        assertThat(result).hasSize(1);

        assertThat(result.get(0).id())
                .isEqualTo(2L);

        assertThat(result.get(0).name())
                .isEqualTo("Mia");

        assertThat(result.get(0).email())
                .isEqualTo("mia@test.com");

        assertThat(result.get(0).handle())
                .isEqualTo("mia");
    }

    @Test
    void getFollowers_whenFollowersExist_returnsFollowers() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount follower = user(
                2L,
                "Reed",
                "reed@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .findFollowers(1L))
                .thenReturn(List.of(follower));

        List<UserSummaryResponse> result = followService.getFollowers(
                "kyle@test.com");

        assertThat(result).hasSize(1);

        assertThat(result.get(0).id())
                .isEqualTo(2L);

        assertThat(result.get(0).name())
                .isEqualTo("Reed");

        assertThat(result.get(0).email())
                .isEqualTo("reed@test.com");

        assertThat(result.get(0).handle())
                .isEqualTo("reed");
    }

    @Test
    void getFollowers_whenNoFollowers_returnsEmptyList() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .findFollowers(1L))
                .thenReturn(List.of());

        List<UserSummaryResponse> result = followService.getFollowers(
                "kyle@test.com");

        assertThat(result).isEmpty();
    }

    @Test
    void getStats_returnsFollowerAndFollowingCounts() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .countByFollowingId(1L))
                .thenReturn(4L);

        when(followRepository
                .countByFollowerId(1L))
                .thenReturn(7L);

        FollowStatsResponse result = followService.getStats(
                "kyle@test.com");

        assertThat(result.followers())
                .isEqualTo(4L);

        assertThat(result.following())
                .isEqualTo(7L);

        verify(followRepository)
                .countByFollowingId(1L);

        verify(followRepository)
                .countByFollowerId(1L);
    }

    @Test
    void follow_whenValid_savesFollowAndReturnsUser() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount targetUser = user(
                2L,
                "Rudy",
                "rudy@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(userAccountRepository
                .findById(2L))
                .thenReturn(Optional.of(targetUser));

        when(followRepository
                .existsByFollowerIdAndFollowingId(
                        1L,
                        2L))
                .thenReturn(false);

        UserSummaryResponse result = followService.follow(
                "kyle@test.com",
                2L);

        assertThat(result.id())
                .isEqualTo(2L);

        assertThat(result.name())
                .isEqualTo("Rudy");

        ArgumentCaptor<Follow> captor = ArgumentCaptor.forClass(
                Follow.class);

        verify(followRepository)
                .save(captor.capture());

        Follow savedFollow = captor.getValue();

        assertThat(savedFollow.getFollower())
                .isSameAs(currentUser);

        assertThat(savedFollow.getFollowing())
                .isSameAs(targetUser);
    }

    @Test
    void follow_whenAlreadyFollowing_doesNotCreateDuplicate() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount targetUser = user(
                2L,
                "Rudy",
                "rudy@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(userAccountRepository
                .findById(2L))
                .thenReturn(Optional.of(targetUser));

        when(followRepository
                .existsByFollowerIdAndFollowingId(
                        1L,
                        2L))
                .thenReturn(true);

        UserSummaryResponse result = followService.follow(
                "kyle@test.com",
                2L);

        assertThat(result.id())
                .isEqualTo(2L);

        verify(followRepository, never())
                .save(any(Follow.class));
    }

    @Test
    void follow_whenTryingToFollowSelf_throwsBadRequest() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        assertThatThrownBy(() -> followService.follow(
                "kyle@test.com",
                1L))
                .isInstanceOf(
                        ResponseStatusException.class)
                .satisfies(exception -> {

                    ResponseStatusException responseException = (ResponseStatusException) exception;

                    assertThat(
                            responseException
                                    .getStatusCode())
                            .isEqualTo(
                                    HttpStatus.BAD_REQUEST);
                });

        verify(followRepository, never())
                .save(any());
    }

    @Test
    void follow_whenTargetUserDoesNotExist_throwsUserNotFound() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(userAccountRepository
                .findById(999L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> followService.follow(
                "kyle@test.com",
                999L))
                .isInstanceOf(
                        UserNotFoundException.class);

        verify(followRepository, never())
                .save(any());
    }

    @Test
    void unfollow_removesFollowRelationship() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        followService.unfollow(
                "kyle@test.com",
                2L);

        verify(followRepository)
                .deleteByFollowerIdAndFollowingId(
                        1L,
                        2L);
    }

    @Test
    void getFriendActivity_whenNoUsersFollowed_returnsEmptyList() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .findFollowedUsers(1L))
                .thenReturn(List.of());

        List<FriendActivityResponse> result = followService.getFriendActivity(
                "kyle@test.com");

        assertThat(result).isEmpty();

        verifyNoInteractions(
                tripMemberRepository);
    }

    @Test
    void getFriendActivity_whenFriendOwnsTrip_returnsTripActivity() {

        UserAccount currentUser = user(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount friend = user(
                2L,
                "Reed",
                "reed@test.com");

        Trip trip = new Trip();
        trip.setId(10L);
        trip.setName("Japan Trip");
        trip.setDestination("Tokyo");
        trip.setStartDate(
                LocalDate.of(
                        2026,
                        12,
                        1));
        trip.setEndDate(
                LocalDate.of(
                        2026,
                        12,
                        5));

        trip.setVisibility(TripVisibility.PUBLIC);

        TripMember ownerMembership = new TripMember();

        ownerMembership.setTrip(trip);
        ownerMembership.setUser(friend);
        ownerMembership.setRole(
                TripMemberRole.OWNER);

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(followRepository
                .findFollowedUsers(1L))
                .thenReturn(List.of(friend));

        when(tripMemberRepository
                .findByUserIdInAndRoleOrderByJoinedAtDesc(
                        List.of(2L),
                        TripMemberRole.OWNER))
                .thenReturn(
                        List.of(ownerMembership));

        List<FriendActivityResponse> result = followService.getFriendActivity(
                "kyle@test.com");

        assertThat(result).hasSize(1);

        FriendActivityResponse activity = result.get(0);

        assertThat(activity.tripId())
                .isEqualTo(10L);

        assertThat(activity.tripName())
                .isEqualTo("Japan Trip");

        assertThat(activity.destination())
                .isEqualTo("Tokyo");

        assertThat(activity.ownerId())
                .isEqualTo(2L);

        assertThat(activity.ownerName())
                .isEqualTo("Reed");

        assertThat(activity.durationDays())
                .isEqualTo(5L);
    }

    @Test
    void getFollowers_whenAuthenticatedUserDoesNotExist_throwsAuthenticatedUserNotFound() {

        when(userAccountRepository
                .findByEmailIgnoreCase(
                        "missing@test.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> followService.getFollowers(
                "missing@test.com"))
                .isInstanceOf(
                        AuthenticatedUserNotFoundException.class);

        verifyNoInteractions(
                followRepository);
    }

    private UserAccount user(
            Long id,
            String name,
            String email) {

        UserAccount user = new UserAccount();

        user.setId(id);
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(
                "hashed-password");

        return user;
    }
}