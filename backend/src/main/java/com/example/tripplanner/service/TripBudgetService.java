package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripBudgetResponse;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class TripBudgetService {

    private final TripRepository tripRepository;
    private final TripItemRepository tripItemRepository;
    private final ExpenseRepository expenseRepository;

    public TripBudgetService(
            TripRepository tripRepository,
            TripItemRepository tripItemRepository,
            ExpenseRepository expenseRepository) {
        this.tripRepository = tripRepository;
        this.tripItemRepository = tripItemRepository;
        this.expenseRepository = expenseRepository;
    }

    public TripBudgetResponse getBudget(Trip trip) {
        List<Expense> expenses = expenseRepository
                .findByTripIdOrderByCreatedAtDesc(trip.getId());

        BigDecimal spent = expenses.stream()
                .map(Expense::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Logged activities are already in "spent", so leave them out here.
        Set<Long> loggedItemIds = expenses.stream()
                .filter(expense -> expense.getTripItem() != null)
                .map(expense -> expense.getTripItem().getId())
                .collect(Collectors.toSet());

        BigDecimal upcoming = tripItemRepository
                .findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId())
                .stream()
                .filter(item -> item.getEstimatedCost() != null)
                .filter(item -> !loggedItemIds.contains(item.getId()))
                .map(TripItem::getEstimatedCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal budget = trip.getBudget();
        BigDecimal remaining = budget == null
                ? null
                : budget.subtract(spent).subtract(upcoming);

        return new TripBudgetResponse(budget, spent, upcoming, remaining);
    }

    @Transactional
    public TripBudgetResponse updateBudget(Trip trip, BigDecimal budget) {
        // Like the rest of the trip, the budget is read-only once the trip is over.
        if (trip.hasEnded()) {
            throw new TripEndedException();
        }

        trip.setBudget(budget);
        tripRepository.save(trip);
        return getBudget(trip);
    }
}
