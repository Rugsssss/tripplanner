package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripBudgetResponse;
import com.example.tripplanner.exception.TripEndedException;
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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripBudgetServiceTest {

    @Mock
    private TripRepository tripRepository;

    @Mock
    private TripItemRepository tripItemRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @InjectMocks
    private TripBudgetService tripBudgetService;

    @Test
    void getBudget_countsLoggedActivitiesOnceAndWorksOutWhatIsLeft() {
        Trip trip = trip(new BigDecimal("1000.00"));

        TripItem loggedDinner = item(1L, trip, new BigDecimal("120.00"));
        TripItem museum = item(2L, trip, new BigDecimal("30.00"));
        TripItem freeWalk = item(3L, trip, null);

        when(expenseRepository.findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(
                        expense(new BigDecimal("120.00"), loggedDinner),
                        expense(new BigDecimal("400.00"), null)));
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(1L))
                .thenReturn(List.of(loggedDinner, museum, freeWalk));

        TripBudgetResponse response = tripBudgetService.getBudget(trip);

        assertThat(response.budget()).isEqualByComparingTo("1000.00");
        assertThat(response.spent()).isEqualByComparingTo("520.00");
        // The dinner is already in "spent", so only the museum is still to come.
        assertThat(response.upcoming()).isEqualByComparingTo("30.00");
        assertThat(response.remaining()).isEqualByComparingTo("450.00");
    }

    @Test
    void getBudget_withoutBudget_leavesRemainingEmpty() {
        Trip trip = trip(null);

        when(expenseRepository.findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(1L))
                .thenReturn(List.of(item(1L, trip, new BigDecimal("50.00"))));

        TripBudgetResponse response = tripBudgetService.getBudget(trip);

        assertThat(response.budget()).isNull();
        assertThat(response.spent()).isEqualByComparingTo("0");
        assertThat(response.upcoming()).isEqualByComparingTo("50.00");
        assertThat(response.remaining()).isNull();
    }

    @Test
    void getBudget_whenOverspent_returnsNegativeRemaining() {
        Trip trip = trip(new BigDecimal("100.00"));

        when(expenseRepository.findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(expense(new BigDecimal("150.00"), null)));
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(1L))
                .thenReturn(List.of());

        TripBudgetResponse response = tripBudgetService.getBudget(trip);

        assertThat(response.remaining()).isEqualByComparingTo("-50.00");
    }

    @Test
    void updateBudget_savesTheNewBudget() {
        Trip trip = trip(null);

        when(expenseRepository.findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(1L))
                .thenReturn(List.of());

        TripBudgetResponse response =
                tripBudgetService.updateBudget(trip, new BigDecimal("800.00"));

        assertThat(trip.getBudget()).isEqualByComparingTo("800.00");
        assertThat(response.remaining()).isEqualByComparingTo("800.00");
        verify(tripRepository).save(trip);
    }

    @Test
    void updateBudget_whenTripHasEnded_throwsTripEndedAndDoesNotSave() {
        Trip trip = trip(new BigDecimal("500.00"));
        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));

        assertThatThrownBy(() ->
                tripBudgetService.updateBudget(trip, new BigDecimal("800.00")))
                .isInstanceOf(TripEndedException.class);

        assertThat(trip.getBudget()).isEqualByComparingTo("500.00");
        verify(tripRepository, never()).save(any());
    }

    private Trip trip(BigDecimal budget) {
        Trip trip = new Trip();
        trip.setId(1L);
        trip.setBudget(budget);
        return trip;
    }

    private TripItem item(Long id, Trip trip, BigDecimal estimatedCost) {
        TripItem item = new TripItem();
        item.setId(id);
        item.setTrip(trip);
        item.setEstimatedCost(estimatedCost);
        return item;
    }

    private Expense expense(BigDecimal amount, TripItem tripItem) {
        Expense expense = new Expense();
        expense.setTotalAmount(amount);
        expense.setTripItem(tripItem);
        return expense;
    }
}
