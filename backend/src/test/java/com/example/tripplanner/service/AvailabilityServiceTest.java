package com.example.tripplanner.service;

import com.example.tripplanner.dto.AvailabilityOverlapResponse;
import com.example.tripplanner.dto.AvailabilityResponse;
import com.example.tripplanner.dto.CreateAvailabilityRequest;
import com.example.tripplanner.dto.UpdateAvailabilityRequest;
import com.example.tripplanner.exception.AvailabilityAccessDeniedException;
import com.example.tripplanner.exception.AvailabilityNotFoundException;
import com.example.tripplanner.exception.InvalidAvailabilityException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMembershipRequiredException;
import com.example.tripplanner.model.Availability;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.AvailabilityRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AvailabilityServiceTest {

    @Mock
    private AvailabilityRepository availabilityRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @InjectMocks
    private AvailabilityService availabilityService;

    @Test
    void createAvailability_withValidRequest_savesAvailability() {
        Trip trip = createTrip();
        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(availabilityRepository.save(any()))
                .thenAnswer(invocation -> {
                    Availability availability = invocation.getArgument(0);

                    availability.setId(10L);
                    availability.setCreatedAt(
                            LocalDateTime.of(
                                    2026, 9, 7, 10, 0));

                    return availability;
                });

        AvailabilityResponse response = availabilityService.createAvailability(
                1L,
                "kyle@test.com",
                request);

        assertEquals(10L, response.id());
        assertEquals(1L, response.tripId());
        assertEquals(1L, response.userId());
        assertEquals(
                LocalDate.of(2099, 10, 2),
                response.date());
        assertEquals(
                LocalTime.of(10, 0),
                response.startTime());
        assertEquals(
                LocalTime.of(14, 0),
                response.endTime());

        verify(availabilityRepository)
                .save(any(Availability.class));
    }

    @Test
    void createAvailability_whenUserIsNotTripMember_throws403Exception() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(false);

        assertThrows(
                TripMembershipRequiredException.class,
                () -> availabilityService.createAvailability(
                        1L,
                        "kyle@test.com",
                        request));

        verify(
                availabilityRepository,
                never()).save(any());
    }

    @Test
    void createAvailability_whenEndTimeIsNotAfterStartTime_throwsException() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2099, 10, 2),
                LocalTime.of(14, 0),
                LocalTime.of(10, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        InvalidAvailabilityException exception = assertThrows(
                InvalidAvailabilityException.class,
                () -> availabilityService
                        .createAvailability(
                                1L,
                                "kyle@test.com",
                                request));

        assertEquals(
                "endTime must be after startTime",
                exception.getMessage());
    }

    @Test
    void createAvailability_whenDateBeforeTripStart_throwsException() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2099, 9, 30),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                InvalidAvailabilityException.class,
                () -> availabilityService.createAvailability(
                        1L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void createAvailability_whenDateAfterTripEnd_throwsException() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2099, 10, 6),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                InvalidAvailabilityException.class,
                () -> availabilityService.createAvailability(
                        1L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void getTripAvailability_whenMember_returnsAvailability() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                user,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(1L))
                .thenReturn(List.of(availability));

        List<AvailabilityResponse> response = availabilityService.getTripAvailability(
                1L,
                "kyle@test.com");

        assertEquals(1, response.size());
        assertEquals(10L, response.get(0).id());
        assertEquals("Kyle", response.get(0).userName());
    }

    @Test
    void updateAvailability_whenOwnerOfSlot_updatesAvailability() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                user,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        UpdateAvailabilityRequest request = new UpdateAvailabilityRequest(
                LocalDate.of(2099, 10, 3),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(availabilityRepository.findById(10L))
                .thenReturn(Optional.of(availability));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(availabilityRepository.save(availability))
                .thenReturn(availability);

        AvailabilityResponse response = availabilityService.updateAvailability(
                10L,
                "kyle@test.com",
                request);

        assertEquals(
                LocalDate.of(2099, 10, 3),
                response.date());
        assertEquals(
                LocalTime.of(12, 0),
                response.startTime());
        assertEquals(
                LocalTime.of(16, 0),
                response.endTime());

        verify(availabilityRepository)
                .save(availability);
    }

    @Test
    void updateAvailability_whenSlotBelongsToAnotherUser_throws403Exception() {
        Trip trip = createTrip();

        UserAccount currentUser = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount otherUser = createUser(
                2L,
                "Mia",
                "mia@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                otherUser,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        UpdateAvailabilityRequest request = new UpdateAvailabilityRequest(
                LocalDate.of(2099, 10, 3),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(availabilityRepository.findById(10L))
                .thenReturn(Optional.of(availability));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                AvailabilityAccessDeniedException.class,
                () -> availabilityService.updateAvailability(
                        10L,
                        "kyle@test.com",
                        request));

        verify(
                availabilityRepository,
                never()).save(any());
    }

    @Test
    void updateAvailability_whenAvailabilityDoesNotExist_throws404Exception() {
        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        UpdateAvailabilityRequest request = new UpdateAvailabilityRequest(
                LocalDate.of(2099, 10, 3),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(availabilityRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                AvailabilityNotFoundException.class,
                () -> availabilityService.updateAvailability(
                        99L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void deleteAvailability_whenOwnerOfSlot_deletesAvailability() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                user,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(availabilityRepository.findById(10L))
                .thenReturn(Optional.of(availability));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        availabilityService.deleteAvailability(
                10L,
                "kyle@test.com");

        verify(availabilityRepository)
                .delete(availability);
    }

    @Test
    void deleteAvailability_whenSlotBelongsToAnotherUser_throws403Exception() {
        Trip trip = createTrip();

        UserAccount currentUser = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount otherUser = createUser(
                2L,
                "Mia",
                "mia@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                otherUser,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(currentUser));

        when(availabilityRepository.findById(10L))
                .thenReturn(Optional.of(availability));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                AvailabilityAccessDeniedException.class,
                () -> availabilityService.deleteAvailability(
                        10L,
                        "kyle@test.com"));

        verify(
                availabilityRepository,
                never()).delete(any());
    }

    @Test
    void getTripOverlaps_withThreeUsers_calculatesCorrectSegments() {
        Trip trip = createTrip();

        UserAccount user1 = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount user2 = createUser(2L, "Mia", "mia@test.com");

        UserAccount user3 = createUser(3L, "Rudy", "rudy@test.com");

        LocalDate date = LocalDate.of(2099, 10, 2);

        Availability slot1 = createAvailability(
                1L,
                trip,
                user1,
                date,
                LocalTime.of(10, 0),
                LocalTime.of(17, 0));

        Availability slot2 = createAvailability(
                2L,
                trip,
                user2,
                date,
                LocalTime.of(12, 0),
                LocalTime.of(18, 0));

        Availability slot3 = createAvailability(
                3L,
                trip,
                user3,
                date,
                LocalTime.of(13, 0),
                LocalTime.of(16, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user1));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(1L))
                .thenReturn(List.of(
                        new TripMember(),
                        new TripMember(),
                        new TripMember()));

        when(availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(1L))
                .thenReturn(List.of(
                        slot1,
                        slot2,
                        slot3));

        List<AvailabilityOverlapResponse> overlaps = availabilityService.getTripOverlaps(
                1L,
                "kyle@test.com");

        assertEquals(3, overlaps.size());

        assertEquals(
                LocalTime.of(12, 0),
                overlaps.get(0).startTime());
        assertEquals(
                LocalTime.of(13, 0),
                overlaps.get(0).endTime());
        assertEquals(
                List.of(1L, 2L),
                overlaps.get(0).availableUserIds());
        assertEquals(2, overlaps.get(0).availableCount());
        assertEquals(3, overlaps.get(0).totalMembers());

        assertEquals(
                LocalTime.of(13, 0),
                overlaps.get(1).startTime());
        assertEquals(
                LocalTime.of(16, 0),
                overlaps.get(1).endTime());
        assertEquals(
                List.of(1L, 2L, 3L),
                overlaps.get(1).availableUserIds());
        assertEquals(3, overlaps.get(1).availableCount());

        assertEquals(
                LocalTime.of(16, 0),
                overlaps.get(2).startTime());
        assertEquals(
                LocalTime.of(17, 0),
                overlaps.get(2).endTime());
        assertEquals(
                List.of(1L, 2L),
                overlaps.get(2).availableUserIds());
    }

    @Test
    void getTripOverlaps_withOnlyOneAvailableUser_returnsEmptyList() {
        Trip trip = createTrip();

        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        Availability slot = createAvailability(
                1L,
                trip,
                user,
                LocalDate.of(2099, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(17, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(1L))
                .thenReturn(List.of(new TripMember()));

        when(availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(1L))
                .thenReturn(List.of(slot));

        List<AvailabilityOverlapResponse> overlaps = availabilityService.getTripOverlaps(
                1L,
                "kyle@test.com");

        assertTrue(overlaps.isEmpty());
    }

    @Test
    void getTripOverlaps_doesNotCountSameUserTwice() {
        Trip trip = createTrip();

        UserAccount user1 = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        UserAccount user2 = createUser(
                2L,
                "Mia",
                "mia@test.com");

        LocalDate date = LocalDate.of(2099, 10, 2);

        Availability user1Slot1 = createAvailability(
                1L,
                trip,
                user1,
                date,
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        Availability user1Slot2 = createAvailability(
                2L,
                trip,
                user1,
                date,
                LocalTime.of(11, 0),
                LocalTime.of(13, 0));

        Availability user2Slot = createAvailability(
                3L,
                trip,
                user2,
                date,
                LocalTime.of(12, 0),
                LocalTime.of(15, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user1));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(1L))
                .thenReturn(List.of(
                        new TripMember(),
                        new TripMember()));

        when(availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(1L))
                .thenReturn(List.of(
                        user1Slot1,
                        user1Slot2,
                        user2Slot));

        List<AvailabilityOverlapResponse> overlaps = availabilityService.getTripOverlaps(
                1L,
                "kyle@test.com");

        assertEquals(1, overlaps.size());

        AvailabilityOverlapResponse overlap = overlaps.get(0);

        assertEquals(
                LocalTime.of(12, 0),
                overlap.startTime());

        assertEquals(
                LocalTime.of(14, 0),
                overlap.endTime());

        assertEquals(
                List.of(1L, 2L),
                overlap.availableUserIds());

        assertEquals(
                2,
                overlap.availableCount());
    }

    @Test
    void createAvailability_whenTripHasEnded_throwsTripEnded() {
        Trip trip = createEndedTrip();
        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                trip.getStartDate(),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                TripEndedException.class,
                () -> availabilityService.createAvailability(
                        1L,
                        "kyle@test.com",
                        request));

        verify(availabilityRepository, never())
                .save(any());
    }

    @Test
    void deleteAvailability_whenTripHasEnded_throwsTripEnded() {
        Trip trip = createEndedTrip();
        UserAccount user = createUser(
                1L,
                "Kyle",
                "kyle@test.com");

        Availability availability = createAvailability(
                10L,
                trip,
                user,
                trip.getStartDate(),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(availabilityRepository.findById(10L))
                .thenReturn(Optional.of(availability));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                TripEndedException.class,
                () -> availabilityService.deleteAvailability(
                        10L,
                        "kyle@test.com"));

        verify(availabilityRepository, never())
                .delete(any());
    }

    private Trip createEndedTrip() {
        Trip trip = createTrip();

        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));

        return trip;
    }

    private Trip createTrip() {
        Trip trip = new Trip();

        trip.setId(1L);
        trip.setName("Japan Trip");
        trip.setDestination("Tokyo");
        trip.setStartDate(
                LocalDate.of(2099, 10, 1));
        trip.setEndDate(
                LocalDate.of(2099, 10, 5));

        return trip;
    }

    private UserAccount createUser(
            Long id,
            String name,
            String email) {

        UserAccount user = new UserAccount();

        user.setId(id);
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash("hashed-password");

        return user;
    }

    private Availability createAvailability(
            Long id,
            Trip trip,
            UserAccount user,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime) {

        Availability availability = new Availability();

        availability.setId(id);
        availability.setTrip(trip);
        availability.setUser(user);
        availability.setDate(date);
        availability.setStartTime(startTime);
        availability.setEndTime(endTime);
        availability.setCreatedAt(
                LocalDateTime.of(
                        2026, 9, 7, 10, 0));

        return availability;
    }
}