package com.example.tripplanner.service;

import com.example.tripplanner.dto.PublicProfileResponse;
import com.example.tripplanner.dto.PublicTripPreview;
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
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private FollowRepository followRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @InjectMocks
    private UserService userService;

    @Test
    void getPublicProfile_returnsFollowCountsAndOnlyOwnedPublicNonTemplateTrips() {
        Long userId = 12L;
        UserAccount user = new UserAccount();
        user.setId(userId);
        user.setName("Alex");
        user.setAvatar("initials");
        user.setCreatedAt(LocalDateTime.of(2026, 1, 1, 12, 0));

        Trip publicTrip = trip(1L, TripVisibility.PUBLIC, false);
        Trip privateTrip = trip(2L, TripVisibility.PRIVATE, false);
        Trip template = trip(3L, TripVisibility.PUBLIC, true);

        when(userAccountRepository.findById(userId)).thenReturn(Optional.of(user));
        when(followRepository.countByFollowingId(userId)).thenReturn(7L);
        when(followRepository.countByFollowerId(userId)).thenReturn(4L);
        when(tripMemberRepository.findByUserIdAndRole(userId, TripMemberRole.OWNER))
                .thenReturn(List.of(
                        membership(publicTrip, user),
                        membership(privateTrip, user),
                        membership(template, user)));

        PublicProfileResponse profile = userService.getPublicProfile(userId);

        assertThat(profile.followers()).isEqualTo(7L);
        assertThat(profile.following()).isEqualTo(4L);
        assertThat(profile.publicTrips())
                .extracting(PublicTripPreview::id)
                .containsExactly(1L);
        assertThat(profile.publicTrips().get(0).destination()).isEqualTo("Kyoto");
    }

    private Trip trip(Long id, TripVisibility visibility, boolean template) {
        Trip trip = new Trip();
        trip.setId(id);
        trip.setName("Japan trip");
        trip.setDestination("Kyoto");
        trip.setStartDate(LocalDate.of(2026, 5, 1));
        trip.setEndDate(LocalDate.of(2026, 5, 7));
        trip.setVisibility(visibility);
        trip.setTemplate(template);
        return trip;
    }

    private TripMember membership(Trip trip, UserAccount user) {
        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(user);
        membership.setRole(TripMemberRole.OWNER);
        return membership;
    }
}
