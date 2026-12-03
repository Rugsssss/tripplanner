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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
public class TripItemService {

    private final TripItemRepository tripItemRepository;
    private final TripRepository tripRepository;
    private final ExpenseRepository expenseRepository;

    public TripItemService(
            TripItemRepository tripItemRepository,
            TripRepository tripRepository,
            ExpenseRepository expenseRepository) {
        this.tripItemRepository = tripItemRepository;
        this.tripRepository = tripRepository;
        this.expenseRepository = expenseRepository;
    }

    public List<TripItemResponse> getTripItems(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        return tripItemRepository
                .findByTripIdOrderByItemDateAscItemTimeAsc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public TripItemResponse createTripItem(
            Long tripId,
            CreateTripItemRequest request) {

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        requireTripNotEnded(trip);
        validateItemDate(trip, request.itemDate());

        TripItem item = new TripItem();
        item.setTrip(trip);
        applyRequest(item, request);
        requireNoTimeConflict(item);

        TripItem saved = tripItemRepository.save(item);
        return toResponse(saved);
    }

    public TripItemResponse getTripItem(Long tripId, Long itemId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        TripItem item = tripItemRepository
                .findByIdAndTripId(itemId, tripId)
                .orElseThrow(() -> new TripItemNotFoundException(tripId, itemId));

        return toResponse(item);
    }

    public TripItemResponse updateTripItem(
            Long tripId,
            Long itemId,
            CreateTripItemRequest request) {

        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        TripItem item = tripItemRepository
                .findByIdAndTripId(itemId, tripId)
                .orElseThrow(() -> new TripItemNotFoundException(tripId, itemId));

        requireTripNotEnded(item.getTrip());
        validateItemDate(item.getTrip(), request.itemDate());
        applyRequest(item, request);
        requireNoTimeConflict(item);

        TripItem updated = tripItemRepository.save(item);
        return toResponse(updated);
    }

    @Transactional
    public void deleteTripItem(Long tripId, Long itemId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        TripItem item = tripItemRepository
                .findByIdAndTripId(itemId, tripId)
                .orElseThrow(() -> new TripItemNotFoundException(tripId, itemId));

        requireTripNotEnded(item.getTrip());

        // Money already spent stays in the expenses; it just loses its link to the activity.
        List<Expense> linkedExpenses = expenseRepository.findByTripItemId(itemId);
        linkedExpenses.forEach(expense -> expense.setTripItem(null));
        expenseRepository.saveAll(linkedExpenses);

        tripItemRepository.delete(item);
    }

    private void requireTripNotEnded(Trip trip) {
        if (trip.hasEnded()) {
            throw new TripEndedException();
        }
    }

    // Activities must fall on one of the trip's days.
    private void validateItemDate(Trip trip, LocalDate itemDate) {
        if (itemDate == null) {
            return;
        }

        if (trip.getStartDate() != null
                && itemDate.isBefore(trip.getStartDate())) {
            throw new InvalidTripItemDateException(
                    "itemDate cannot be before the trip start date");
        }

        if (trip.getEndDate() != null
                && itemDate.isAfter(trip.getEndDate())) {
            throw new InvalidTripItemDateException(
                    "itemDate cannot be after the trip end date");
        }
    }

    // Timed activities on the same day can't overlap; untimed ones never conflict.
    private void requireNoTimeConflict(TripItem item) {
        if (item.getItemDate() == null || item.getItemTime() == null) {
            return;
        }

        int start = minuteOfDay(item.getItemTime());
        int end = start + item.getDurationMinutes();

        for (TripItem other : tripItemRepository.findByTripIdAndItemDate(
                item.getTrip().getId(), item.getItemDate())) {
            if (other.getId() != null && other.getId().equals(item.getId())) {
                continue;
            }
            if (other.getItemTime() == null) {
                continue;
            }

            int otherStart = minuteOfDay(other.getItemTime());
            int otherEnd = otherStart
                    + (other.getDurationMinutes() != null ? other.getDurationMinutes() : 60);

            if (start < otherEnd && otherStart < end) {
                throw new TripItemConflictException(
                        "This overlaps with \"" + other.getTitle() + "\" ("
                                + other.getItemTime() + " – "
                                + LocalTime.MIN.plusMinutes(otherEnd % (24 * 60))
                                + "). Pick a different time.");
            }
        }
    }

    private static int minuteOfDay(LocalTime time) {
        return time.getHour() * 60 + time.getMinute();
    }

    private void applyRequest(TripItem item, CreateTripItemRequest request) {
        item.setTitle(request.title());
        item.setItemType(request.itemType());
        item.setLocation(request.location());
        item.setItemDate(request.itemDate());
        item.setItemTime(request.itemTime());
        item.setNotes(request.notes());
        item.setEstimatedCost(request.estimatedCost());
        item.setBookingUrl(request.bookingUrl());

        if (request.itemTime() == null) {
            item.setDurationMinutes(null);
        } else {
            item.setDurationMinutes(
                    request.durationMinutes() != null
                            ? request.durationMinutes()
                            : 60);
        }
    }

    private TripItemResponse toResponse(TripItem item) {
        return new TripItemResponse(
                item.getId(),
                item.getTrip().getId(),
                item.getTitle(),
                item.getItemType(),
                item.getLocation(),
                item.getItemDate(),
                item.getItemTime(),
                item.getNotes(),
                item.getEstimatedCost(),
                item.getDurationMinutes(),
                item.getCreatedAt(),
                item.getBookingUrl());
    }
}
