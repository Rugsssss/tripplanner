package com.example.tripplanner.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.dto.UpdateTripRequest;
import com.example.tripplanner.exception.ActivitiesOutsideTripDatesException;
import com.example.tripplanner.exception.InvalidTripDatesException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.repository.AvailabilityRepository;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.ExpenseSplitRepository;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripInvitationRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.support.TripTestFactory;

@ExtendWith(MockitoExtension.class)
class TripServiceTest {

    private static final String OWNER_EMAIL = "owner@example.com";

    private static final Long USER_ID = 7L;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private TripItemRepository tripItemRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private TripAnnouncementRepository tripAnnouncementRepository;

    @Mock
    private TripInvitationRepository tripInvitationRepository;

    @Mock
    private AvailabilityRepository availabilityRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private ExpenseSplitRepository expenseSplitRepository;

    @Mock
    private TripAccessService tripAccessService;

    @InjectMocks
    private TripService tripService;

    @Test
    void createTrip_savesAndReturnsResponse() {
        CreateTripRequest request = TripTestFactory.sampleCreateRequest();

        when(tripRepository.save(any(Trip.class))).thenAnswer(invocation -> {
            Trip trip = invocation.getArgument(0);
            trip.setId(TripTestFactory.SAMPLE_ID);
            return trip;
        });

        TripResponse response = tripService.createTrip(request);

        assertThat(response.id()).isEqualTo(TripTestFactory.SAMPLE_ID);
        assertThat(response.name()).isEqualTo(request.name());
        assertThat(response.destination()).isEqualTo(request.destination());
        verify(tripRepository).save(any(Trip.class));
    }

    @Test
    void createTrip_withEndDateBeforeStartDate_throws() {
        CreateTripRequest request = new CreateTripRequest(
                "Japan 2026", "Tokyo",
                LocalDate.of(2099, 9, 18), LocalDate.of(2099, 9, 10),
                null, null);

        assertThatThrownBy(() -> tripService.createTrip(request))
                .isInstanceOf(InvalidTripDatesException.class);

        verify(tripRepository, never()).save(any());
    }
    //get tests 
    @Test
    void getAllTrips_returnsTripsFromRepository() {
        Trip trip = TripTestFactory.sampleTrip();
        when(tripRepository.findAll()).thenReturn(List.of(trip));
        List<Trip> result = tripService.getAllTrips();
        
        assertThat(result).containsExactly(trip);
        verify(tripRepository).findAll();
    }
    
    @Test
    void getTripById_whenFound_returnsTrip() {
        Trip trip = TripTestFactory.sampleTrip();
        when(tripRepository.findById(trip.getId()))
            .thenReturn(Optional.of(trip));
        Optional<Trip> result = tripService.getTripById(trip.getId());
        assertThat(result).contains(trip);
        verify(tripRepository).findById(trip.getId());
    }
    
    @Test
    void getTripById_whenNotFound_returnsEmpty() {
        Long id = 999L;
        when(tripRepository.findById(id))
            .thenReturn(Optional.empty());
        Optional<Trip> result = tripService.getTripById(id);
        
        assertThat(result).isEmpty();
        verify(tripRepository).findById(id);
    }

    @Test
    void updateTrip_whenOwner_updatesFieldsAndReturnsResponse() {
        Trip trip = TripTestFactory.sampleTrip();
        UpdateTripRequest request = TripTestFactory.sampleUpdateRequest();

        when(tripAccessService.requireOwner(trip.getId(), OWNER_EMAIL))
                .thenReturn(new TripMember());
        when(tripAccessService.requireTrip(trip.getId())).thenReturn(trip);
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId()))
                .thenReturn(List.of());
        when(tripRepository.save(trip)).thenReturn(trip);

        TripResponse response = tripService.updateTrip(trip.getId(), OWNER_EMAIL, request);

        assertThat(response.name()).isEqualTo("Japan Autumn 2026");
        assertThat(response.destination()).isEqualTo("Kyoto");
        assertThat(response.startDate()).isEqualTo(LocalDate.of(2099, 10, 1));
        assertThat(response.endDate()).isEqualTo(LocalDate.of(2099, 10, 10));
        assertThat(response.visibility()).isEqualTo(TripVisibility.PUBLIC);
        assertThat(trip.getName()).isEqualTo("Japan Autumn 2026");
        verify(tripRepository).save(trip);
    }

    @Test
    void updateTrip_whenStartDateChanges_shiftsItineraryItems() {
        Trip trip = TripTestFactory.sampleTrip();
        TripItem item = new TripItem();
        item.setItemDate(LocalDate.of(2099, 9, 12));

        UpdateTripRequest request = new UpdateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2099, 9, 20),
                LocalDate.of(2099, 9, 28),
                TripVisibility.PRIVATE);

        when(tripAccessService.requireOwner(trip.getId(), OWNER_EMAIL))
                .thenReturn(new TripMember());
        when(tripAccessService.requireTrip(trip.getId())).thenReturn(trip);
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId()))
                .thenReturn(List.of(item));
        when(tripRepository.save(trip)).thenReturn(trip);

        tripService.updateTrip(trip.getId(), OWNER_EMAIL, request);

        assertThat(item.getItemDate()).isEqualTo(LocalDate.of(2099, 9, 22));
        verify(tripItemRepository).saveAll(List.of(item));
    }

    @Test
    void updateTrip_whenShorterTripWouldStrandActivity_throwsAndChangesNothing() {
        Trip trip = TripTestFactory.sampleTrip();
        TripItem item = new TripItem();
        item.setItemDate(LocalDate.of(2099, 9, 17));

        UpdateTripRequest request = new UpdateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2099, 9, 10),
                LocalDate.of(2099, 9, 15),
                TripVisibility.PRIVATE);

        when(tripAccessService.requireOwner(trip.getId(), OWNER_EMAIL))
                .thenReturn(new TripMember());
        when(tripAccessService.requireTrip(trip.getId())).thenReturn(trip);
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId()))
                .thenReturn(List.of(item));

        assertThatThrownBy(() -> tripService.updateTrip(trip.getId(), OWNER_EMAIL, request))
                .isInstanceOf(ActivitiesOutsideTripDatesException.class)
                .hasMessageStartingWith("1 activity would fall outside");

        assertThat(trip.getEndDate()).isEqualTo(LocalDate.of(2099, 9, 18));
        assertThat(item.getItemDate()).isEqualTo(LocalDate.of(2099, 9, 17));
        verify(tripRepository, never()).save(any());
    }

    @Test
    void updateTrip_whenShorterTripStillCoversActivities_saves() {
        Trip trip = TripTestFactory.sampleTrip();
        TripItem item = new TripItem();
        item.setItemDate(LocalDate.of(2099, 9, 15));

        UpdateTripRequest request = new UpdateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2099, 9, 10),
                LocalDate.of(2099, 9, 15),
                TripVisibility.PRIVATE);

        when(tripAccessService.requireOwner(trip.getId(), OWNER_EMAIL))
                .thenReturn(new TripMember());
        when(tripAccessService.requireTrip(trip.getId())).thenReturn(trip);
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId()))
                .thenReturn(List.of(item));
        when(tripRepository.save(trip)).thenReturn(trip);

        TripResponse response = tripService.updateTrip(trip.getId(), OWNER_EMAIL, request);

        assertThat(response.endDate()).isEqualTo(LocalDate.of(2099, 9, 15));
        verify(tripItemRepository, never()).saveAll(any());
    }

    @Test
    void updateTrip_whenTripHasEnded_throwsTripEnded() {
        Trip trip = TripTestFactory.sampleTrip();
        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));

        when(tripAccessService.requireOwner(trip.getId(), OWNER_EMAIL))
                .thenReturn(new TripMember());
        when(tripAccessService.requireTrip(trip.getId())).thenReturn(trip);

        assertThatThrownBy(() -> tripService.updateTrip(
                trip.getId(), OWNER_EMAIL, TripTestFactory.sampleUpdateRequest()))
                .isInstanceOf(TripEndedException.class);

        verify(tripRepository, never()).save(any());
    }

    @Test
    void updateTrip_withEndDateBeforeStartDate_throws() {
        UpdateTripRequest request = new UpdateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2099, 9, 18),
                LocalDate.of(2099, 9, 10),
                TripVisibility.PRIVATE);

        assertThatThrownBy(() -> tripService.updateTrip(1L, OWNER_EMAIL, request))
                .isInstanceOf(InvalidTripDatesException.class);

        verify(tripAccessService, never()).requireOwner(anyLong(), any());
        verify(tripRepository, never()).save(any());
    }

    @Test
    void removeUserFromAllTrips_deletesOwnedTripsAndClearsUserFromOtherTrips() {
        Trip ownedTrip = TripTestFactory.sampleTrip();
        TripMember ownership = new TripMember();
        ownership.setTrip(ownedTrip);
        ownership.setRole(TripMemberRole.OWNER);

        Expense paidExpense = new Expense();
        paidExpense.setId(30L);

        when(tripMemberRepository.findByUserIdAndRole(USER_ID, TripMemberRole.OWNER))
                .thenReturn(List.of(ownership));
        when(expenseRepository.findByPaidByIdOrCreatedById(USER_ID, USER_ID))
                .thenReturn(List.of(paidExpense));

        tripService.removeUserFromAllTrips(USER_ID);

        verify(tripRepository).delete(ownedTrip);
        verify(expenseSplitRepository).deleteByExpenseId(30L);
        verify(expenseRepository).deleteAll(List.of(paidExpense));
        verify(expenseSplitRepository).deleteByUserId(USER_ID);
        verify(availabilityRepository).deleteByUserId(USER_ID);
        verify(tripInvitationRepository).deleteByInviterIdOrInviteeId(USER_ID, USER_ID);
        verify(tripMemberRepository).deleteByUserId(USER_ID);
    }

    @Test
    void removeUserFromAllTrips_withNoOwnedTrips_deletesNoTrips() {
        when(tripMemberRepository.findByUserIdAndRole(USER_ID, TripMemberRole.OWNER))
                .thenReturn(List.of());

        tripService.removeUserFromAllTrips(USER_ID);

        verify(tripRepository, never()).delete(any());
        verify(tripMemberRepository).deleteByUserId(USER_ID);
    }
}
