package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateTripItemRequest;
import com.example.tripplanner.dto.TripItemResponse;
import com.example.tripplanner.exception.InvalidTripItemDateException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripItemConflictException;
import com.example.tripplanner.exception.TripItemNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripItemServiceTest {

    @Mock
    private TripItemRepository tripItemRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @InjectMocks
    private TripItemService tripItemService;

    @Test
    void createTripItem_whenTripExists_savesAndReturnsResponse() {
        Long tripId = 1L;

        Trip trip = new Trip();
        trip.setId(tripId);

        CreateTripItemRequest request = new CreateTripItemRequest(
                "Dinner at Sushi Dai",
                "Food",
                "Toyosu Market",
                LocalDate.of(2099, 12, 15),
                LocalTime.of(19, 30),
                "Reservation for 5 people",
                new BigDecimal("120.00"));

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(trip));

        when(tripItemRepository.save(any(TripItem.class)))
                .thenAnswer(invocation -> {
                    TripItem item = invocation.getArgument(0);
                    item.setId(10L);
                    return item;
                });

        TripItemResponse response = tripItemService.createTripItem(tripId, request);

        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.tripId()).isEqualTo(tripId);
        assertThat(response.title()).isEqualTo(request.title());
        assertThat(response.itemType()).isEqualTo(request.itemType());
        assertThat(response.location()).isEqualTo(request.location());
        assertThat(response.estimatedCost())
                .isEqualByComparingTo(request.estimatedCost());

        verify(tripRepository).findById(tripId);
        verify(tripItemRepository).save(any(TripItem.class));
    }

    @Test
    void createTripItem_withBookingUrl_savesAndReturnsIt() {
        Long tripId = 1L;

        Trip trip = new Trip();
        trip.setId(tripId);

        CreateTripItemRequest request = new CreateTripItemRequest(
                "teamLab Planets",
                "Attraction",
                "Toyosu",
                LocalDate.of(2026, 12, 15),
                null,
                null,
                new BigDecimal("40.00"),
                null,
                "https://www.klook.com/activity/12345");

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(trip));

        when(tripItemRepository.save(any(TripItem.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TripItemResponse response = tripItemService.createTripItem(tripId, request);

        assertThat(response.bookingUrl())
                .isEqualTo("https://www.klook.com/activity/12345");
    }

    @Test
    void createTripItem_whenTripDoesNotExist_throwsTripNotFound() {
        Long tripId = 999L;

        CreateTripItemRequest request = new CreateTripItemRequest(
                "Dinner",
                "Food",
                "Sydney",
                LocalDate.of(2099, 12, 15),
                null,
                null,
                null);

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripItemService.createTripItem(tripId, request))
                .isInstanceOf(TripNotFoundException.class);

        verify(tripItemRepository, never()).save(any());
    }

    @Test
    void createTripItem_whenDateBeforeTripStart_throwsAndDoesNotSave() {
        Long tripId = 1L;

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(datedTrip(tripId)));

        assertThatThrownBy(() -> tripItemService.createTripItem(
                tripId, requestOn(LocalDate.of(2099, 11, 30))))
                .isInstanceOf(InvalidTripItemDateException.class)
                .hasMessage("itemDate cannot be before the trip start date");

        verify(tripItemRepository, never()).save(any());
    }

    @Test
    void createTripItem_whenDateAfterTripEnd_throwsAndDoesNotSave() {
        Long tripId = 1L;

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(datedTrip(tripId)));

        assertThatThrownBy(() -> tripItemService.createTripItem(
                tripId, requestOn(LocalDate.of(2099, 12, 8))))
                .isInstanceOf(InvalidTripItemDateException.class)
                .hasMessage("itemDate cannot be after the trip end date");

        verify(tripItemRepository, never()).save(any());
    }

    @Test
    void createTripItem_onFirstAndLastTripDay_saves() {
        Long tripId = 1L;

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(datedTrip(tripId)));

        when(tripItemRepository.save(any(TripItem.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TripItemResponse firstDay = tripItemService.createTripItem(
                tripId, requestOn(LocalDate.of(2099, 12, 1)));
        TripItemResponse lastDay = tripItemService.createTripItem(
                tripId, requestOn(LocalDate.of(2099, 12, 7)));

        assertThat(firstDay.itemDate()).isEqualTo(LocalDate.of(2099, 12, 1));
        assertThat(lastDay.itemDate()).isEqualTo(LocalDate.of(2099, 12, 7));
    }

    @Test
    void getTripItems_whenTripExists_returnsItems() {
        Long tripId = 1L;

        Trip trip = new Trip();
        trip.setId(tripId);

        TripItem item = new TripItem();
        item.setId(10L);
        item.setTrip(trip);
        item.setTitle("Visit Senso-ji");
        item.setItemType("Sightseeing");
        item.setLocation("Asakusa");
        item.setItemDate(LocalDate.of(2099, 12, 16));
        item.setItemTime(LocalTime.of(10, 0));

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository
                .findByTripIdOrderByItemDateAscItemTimeAsc(tripId))
                .thenReturn(List.of(item));

        List<TripItemResponse> result = tripItemService.getTripItems(tripId);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().id()).isEqualTo(10L);
        assertThat(result.getFirst().tripId()).isEqualTo(tripId);
        assertThat(result.getFirst().title())
                .isEqualTo("Visit Senso-ji");

        verify(tripRepository).existsById(tripId);
        verify(tripItemRepository)
                .findByTripIdOrderByItemDateAscItemTimeAsc(tripId);
    }

    @Test
    void getTripItems_whenTripDoesNotExist_throwsTripNotFound() {
        Long tripId = 999L;

        when(tripRepository.existsById(tripId))
                .thenReturn(false);

        assertThatThrownBy(() -> tripItemService.getTripItems(tripId))
                .isInstanceOf(TripNotFoundException.class);

        verify(
                tripItemRepository,
                never()).findByTripIdOrderByItemDateAscItemTimeAsc(tripId);
    }

    @Test
    void getTripItem_whenItemExists_returnsResponse() {
        Long tripId = 1L;
        Long itemId = 10L;

        Trip trip = new Trip();
        trip.setId(tripId);

        TripItem item = new TripItem();
        item.setId(itemId);
        item.setTrip(trip);
        item.setTitle("Dinner in Tokyo");
        item.setItemType("Food");
        item.setLocation("Shibuya");
        item.setItemDate(LocalDate.of(2099, 12, 15));
        item.setItemTime(LocalTime.of(19, 30));

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(item));

        TripItemResponse result = tripItemService.getTripItem(tripId, itemId);

        assertThat(result.id()).isEqualTo(itemId);
        assertThat(result.tripId()).isEqualTo(tripId);
        assertThat(result.title()).isEqualTo("Dinner in Tokyo");

        verify(tripRepository).existsById(tripId);
        verify(tripItemRepository).findByIdAndTripId(itemId, tripId);
    }

    @Test
    void getTripItem_whenItemDoesNotExist_throwsTripItemNotFound() {
        Long tripId = 1L;
        Long itemId = 999L;

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripItemService.getTripItem(tripId, itemId))
                .isInstanceOf(TripItemNotFoundException.class);

        verify(tripRepository).existsById(tripId);
        verify(tripItemRepository).findByIdAndTripId(itemId, tripId);
    }

    // atest for update logic
    @Test
    void updateTripItem_whenItemExists_updatesAndReturnsResponse() {
        Long tripId = 1L;
        Long itemId = 10L;

        Trip trip = new Trip();
        trip.setId(tripId);

        TripItem existingItem = new TripItem();
        existingItem.setId(itemId);
        existingItem.setTrip(trip);
        existingItem.setTitle("Old Dinner");
        existingItem.setItemType("Food");
        existingItem.setLocation("Shibuya");
        existingItem.setItemDate(LocalDate.of(2099, 12, 15));
        existingItem.setItemTime(LocalTime.of(19, 0));

        CreateTripItemRequest request = new CreateTripItemRequest(
                "Dinner in Shinjuku",
                "Food",
                "Shinjuku",
                LocalDate.of(2099, 12, 15),
                LocalTime.of(20, 0),
                "Updated reservation",
                new BigDecimal("95.00"));

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(existingItem));

        when(tripItemRepository.save(existingItem))
                .thenReturn(existingItem);

        TripItemResponse result = tripItemService.updateTripItem(tripId, itemId, request);

        assertThat(result.id()).isEqualTo(itemId);
        assertThat(result.tripId()).isEqualTo(tripId);
        assertThat(result.title()).isEqualTo("Dinner in Shinjuku");
        assertThat(result.location()).isEqualTo("Shinjuku");
        assertThat(result.itemTime()).isEqualTo(LocalTime.of(20, 0));
        assertThat(result.estimatedCost())
                .isEqualByComparingTo("95.00");

        verify(tripRepository).existsById(tripId);
        verify(tripItemRepository).findByIdAndTripId(itemId, tripId);
        verify(tripItemRepository).save(existingItem);
    }

    @Test
    void updateTripItem_whenDateOutsideTrip_throwsAndKeepsOriginalDate() {
        Long tripId = 1L;
        Long itemId = 10L;

        TripItem existingItem = new TripItem();
        existingItem.setId(itemId);
        existingItem.setTrip(datedTrip(tripId));
        existingItem.setItemDate(LocalDate.of(2099, 12, 2));

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(existingItem));

        assertThatThrownBy(() -> tripItemService.updateTripItem(
                tripId, itemId, requestOn(LocalDate.of(2099, 12, 8))))
                .isInstanceOf(InvalidTripItemDateException.class);

        assertThat(existingItem.getItemDate()).isEqualTo(LocalDate.of(2099, 12, 2));
        verify(tripItemRepository, never()).save(any());
    }

    // generetaed test
    @Test
    void deleteTripItem_whenItemExists_deletesItem() {
        Long tripId = 1L;
        Long itemId = 10L;

        Trip trip = new Trip();
        trip.setId(tripId);

        TripItem item = new TripItem();
        item.setId(itemId);
        item.setTrip(trip);

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(item));

        tripItemService.deleteTripItem(tripId, itemId);

        verify(tripRepository).existsById(tripId);
        verify(tripItemRepository).findByIdAndTripId(itemId, tripId);
        verify(tripItemRepository).delete(item);
    }

    @Test
    void deleteTripItem_whenLoggedAsExpense_keepsTheExpenseButUnlinksIt() {
        Long tripId = 1L;
        Long itemId = 10L;

        Trip trip = new Trip();
        trip.setId(tripId);

        TripItem item = new TripItem();
        item.setId(itemId);
        item.setTrip(trip);

        Expense expense = new Expense();
        expense.setTripItem(item);

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(item));

        when(expenseRepository.findByTripItemId(itemId))
                .thenReturn(List.of(expense));

        tripItemService.deleteTripItem(tripId, itemId);

        assertThat(expense.getTripItem()).isNull();
        verify(expenseRepository).saveAll(List.of(expense));
        verify(tripItemRepository).delete(item);
    }

    @Test
    void deleteTripItem_whenItemDoesNotExist_throwsTripItemNotFound() {
        Long tripId = 1L;
        Long itemId = 999L;

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripItemService.deleteTripItem(tripId, itemId))
                .isInstanceOf(TripItemNotFoundException.class);

        verify(tripItemRepository, never()).delete(any());
    }

    @Test
    void createTripItem_whenTripHasEnded_throwsTripEnded() {
        Long tripId = 1L;
        Trip trip = endedTrip(tripId);

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(trip));

        assertThatThrownBy(() -> tripItemService.createTripItem(
                tripId, requestOn(trip.getStartDate())))
                .isInstanceOf(TripEndedException.class);

        verify(tripItemRepository, never()).save(any());
    }

    @Test
    void deleteTripItem_whenTripHasEnded_throwsTripEnded() {
        Long tripId = 1L;
        Long itemId = 10L;

        TripItem item = new TripItem();
        item.setId(itemId);
        item.setTrip(endedTrip(tripId));

        when(tripRepository.existsById(tripId))
                .thenReturn(true);

        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(item));

        assertThatThrownBy(() -> tripItemService.deleteTripItem(tripId, itemId))
                .isInstanceOf(TripEndedException.class);

        verify(tripItemRepository, never()).delete(any());
    }

    @Test
    void createTripItem_whenTimeOverlapsExistingItem_throwsConflict() {
        Long tripId = 1L;
        Trip trip = datedTrip(tripId);
        LocalDate day = LocalDate.of(2099, 12, 2);

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(trip));
        when(tripItemRepository.findByTripIdAndItemDate(tripId, day))
                .thenReturn(List.of(timedItem(20L, trip, day, LocalTime.of(19, 0), 60)));

        assertThatThrownBy(() -> tripItemService.createTripItem(
                tripId, timedRequest(day, LocalTime.of(19, 30), 60)))
                .isInstanceOf(TripItemConflictException.class)
                .hasMessageContaining("Dinner");

        verify(tripItemRepository, never()).save(any());
    }

    @Test
    void createTripItem_whenItemStartsAsOtherEnds_isAllowed() {
        Long tripId = 1L;
        Trip trip = datedTrip(tripId);
        LocalDate day = LocalDate.of(2099, 12, 2);

        when(tripRepository.findById(tripId))
                .thenReturn(Optional.of(trip));
        when(tripItemRepository.findByTripIdAndItemDate(tripId, day))
                .thenReturn(List.of(timedItem(20L, trip, day, LocalTime.of(19, 0), 60)));
        when(tripItemRepository.save(any(TripItem.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TripItemResponse response = tripItemService.createTripItem(
                tripId, timedRequest(day, LocalTime.of(20, 0), 60));

        assertThat(response.itemTime()).isEqualTo(LocalTime.of(20, 0));
    }

    @Test
    void updateTripItem_doesNotConflictWithItself() {
        Long tripId = 1L;
        Long itemId = 20L;
        Trip trip = datedTrip(tripId);
        LocalDate day = LocalDate.of(2099, 12, 2);
        TripItem item = timedItem(itemId, trip, day, LocalTime.of(19, 0), 60);

        when(tripRepository.existsById(tripId))
                .thenReturn(true);
        when(tripItemRepository.findByIdAndTripId(itemId, tripId))
                .thenReturn(Optional.of(item));
        when(tripItemRepository.findByTripIdAndItemDate(tripId, day))
                .thenReturn(List.of(item));
        when(tripItemRepository.save(any(TripItem.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TripItemResponse response = tripItemService.updateTripItem(
                tripId, itemId, timedRequest(day, LocalTime.of(19, 30), 90));

        assertThat(response.durationMinutes()).isEqualTo(90);
    }

    // trip that finished yesterday
    private Trip endedTrip(Long tripId) {
        Trip trip = new Trip();
        trip.setId(tripId);
        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));
        return trip;
    }

    // trip running 1-7 Dec 2099
    private Trip datedTrip(Long tripId) {
        Trip trip = new Trip();
        trip.setId(tripId);
        trip.setStartDate(LocalDate.of(2099, 12, 1));
        trip.setEndDate(LocalDate.of(2099, 12, 7));
        return trip;
    }

    private TripItem timedItem(Long id, Trip trip, LocalDate day, LocalTime time, int minutes) {
        TripItem item = new TripItem();
        item.setId(id);
        item.setTrip(trip);
        item.setTitle("Dinner");
        item.setItemType("Food & Drink");
        item.setItemDate(day);
        item.setItemTime(time);
        item.setDurationMinutes(minutes);
        return item;
    }

    private CreateTripItemRequest timedRequest(LocalDate day, LocalTime time, int minutes) {
        return new CreateTripItemRequest(
                "Museum", "Attraction", null, day, time, null, null, minutes);
    }

    private CreateTripItemRequest requestOn(LocalDate itemDate) {
        return new CreateTripItemRequest(
                "Visit Senso-ji",
                "Sightseeing",
                "Asakusa",
                itemDate,
                null,
                null,
                null);
    }
}