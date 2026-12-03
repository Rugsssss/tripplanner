package com.example.tripplanner.service;

import com.example.tripplanner.dto.AvailabilityResponse;
import com.example.tripplanner.dto.CreateAvailabilityRequest;
import com.example.tripplanner.dto.UpdateAvailabilityRequest;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.AvailabilityAccessDeniedException;
import com.example.tripplanner.exception.AvailabilityNotFoundException;
import com.example.tripplanner.exception.InvalidAvailabilityException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMembershipRequiredException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.Availability;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.AvailabilityRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import com.example.tripplanner.dto.AvailabilityOverlapResponse;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;

@Service
public class AvailabilityService {

    private final AvailabilityRepository availabilityRepository;
    private final TripRepository tripRepository;
    private final UserAccountRepository userAccountRepository;
    private final TripMemberRepository tripMemberRepository;

    public AvailabilityService(
            AvailabilityRepository availabilityRepository,
            TripRepository tripRepository,
            UserAccountRepository userAccountRepository,
            TripMemberRepository tripMemberRepository) {

        this.availabilityRepository = availabilityRepository;
        this.tripRepository = tripRepository;
        this.userAccountRepository = userAccountRepository;
        this.tripMemberRepository = tripMemberRepository;
    }

    public AvailabilityResponse createAvailability(
            Long tripId,
            String userEmail,
            CreateAvailabilityRequest request) {

        Trip trip = getTrip(tripId);
        UserAccount user = getAuthenticatedUser(userEmail);

        requireTripMembership(tripId, user.getId());
        requireTripNotEnded(trip);

        validateAvailability(
                trip,
                request.date(),
                request.startTime(),
                request.endTime());

        Availability availability = new Availability();
        availability.setTrip(trip);
        availability.setUser(user);
        availability.setDate(request.date());
        availability.setStartTime(request.startTime());
        availability.setEndTime(request.endTime());

        Availability saved = availabilityRepository.save(availability);

        return toResponse(saved);
    }

    public List<AvailabilityResponse> getTripAvailability(
            Long tripId,
            String userEmail) {

        getTrip(tripId);

        UserAccount user = getAuthenticatedUser(userEmail);

        requireTripMembership(tripId, user.getId());

        return availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public AvailabilityResponse updateAvailability(
            Long availabilityId,
            String userEmail,
            UpdateAvailabilityRequest request) {

        UserAccount user = getAuthenticatedUser(userEmail);

        Availability availability = availabilityRepository.findById(availabilityId)
                .orElseThrow(() -> new AvailabilityNotFoundException(
                        availabilityId));

        Long tripId = availability.getTrip().getId();

        requireTripMembership(tripId, user.getId());

        if (!availability.getUser().getId().equals(user.getId())) {
            throw new AvailabilityAccessDeniedException();
        }

        requireTripNotEnded(availability.getTrip());

        validateAvailability(
                availability.getTrip(),
                request.date(),
                request.startTime(),
                request.endTime());

        availability.setDate(request.date());
        availability.setStartTime(request.startTime());
        availability.setEndTime(request.endTime());

        Availability saved = availabilityRepository.save(availability);

        return toResponse(saved);
    }

    public void deleteAvailability(
            Long availabilityId,
            String userEmail) {

        UserAccount user = getAuthenticatedUser(userEmail);

        Availability availability = availabilityRepository.findById(availabilityId)
                .orElseThrow(() -> new AvailabilityNotFoundException(
                        availabilityId));

        Long tripId = availability.getTrip().getId();

        requireTripMembership(tripId, user.getId());

        if (!availability.getUser().getId().equals(user.getId())) {
            throw new AvailabilityAccessDeniedException();
        }

        requireTripNotEnded(availability.getTrip());

        availabilityRepository.delete(availability);
    }

    private Trip getTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));
    }

    private UserAccount getAuthenticatedUser(String email) {
        return userAccountRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(email));
    }

    private void requireTripMembership(
            Long tripId,
            Long userId) {

        if (!tripMemberRepository
                .existsByTripIdAndUserId(tripId, userId)) {

            throw new TripMembershipRequiredException();
        }
    }

    private void requireTripNotEnded(Trip trip) {
        if (trip.hasEnded()) {
            throw new TripEndedException();
        }
    }

    private void validateAvailability(
            Trip trip,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime) {

        if (!endTime.isAfter(startTime)) {
            throw new InvalidAvailabilityException(
                    "endTime must be after startTime");
        }

        if (trip.getStartDate() != null
                && date.isBefore(trip.getStartDate())) {

            throw new InvalidAvailabilityException(
                    "Availability date cannot be before the trip start date");
        }

        if (trip.getEndDate() != null
                && date.isAfter(trip.getEndDate())) {

            throw new InvalidAvailabilityException(
                    "Availability date cannot be after the trip end date");
        }
    }

    private AvailabilityResponse toResponse(
            Availability availability) {

        return new AvailabilityResponse(
                availability.getId(),
                availability.getTrip().getId(),
                availability.getUser().getId(),
                availability.getUser().getName(),
                availability.getUser().getEmail(),
                availability.getDate(),
                availability.getStartTime(),
                availability.getEndTime(),
                availability.getCreatedAt());
    }

    // overlap calculation
    public List<AvailabilityOverlapResponse> getTripOverlaps(
            Long tripId,
            String userEmail) {

        getTrip(tripId);

        UserAccount user = getAuthenticatedUser(userEmail);

        requireTripMembership(tripId, user.getId());

        int totalMembers = tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(tripId)
                .size();

        List<Availability> availability = availabilityRepository
                .findByTripIdOrderByDateAscStartTimeAsc(tripId);

        Map<LocalDate, List<Availability>> byDate = availability.stream()
                .collect(
                        java.util.stream.Collectors.groupingBy(
                                Availability::getDate));

        List<AvailabilityOverlapResponse> results = new ArrayList<>();

        for (Map.Entry<LocalDate, List<Availability>> entry : byDate.entrySet()) {

            results.addAll(
                    calculateOverlapsForDate(
                            entry.getKey(),
                            entry.getValue(),
                            totalMembers));
        }

        results.sort(
                Comparator
                        .comparing(
                                AvailabilityOverlapResponse::date)
                        .thenComparing(
                                AvailabilityOverlapResponse::startTime));

        return results;
    }

    private List<AvailabilityOverlapResponse> calculateOverlapsForDate(
            LocalDate date,
            List<Availability> availability,
            int totalMembers) {

        List<TimeEvent> events = new ArrayList<>();

        for (Availability slot : availability) {

            events.add(
                    new TimeEvent(
                            slot.getStartTime(),
                            slot.getUser().getId(),
                            true));

            events.add(
                    new TimeEvent(
                            slot.getEndTime(),
                            slot.getUser().getId(),
                            false));
        }

        events.sort(
                Comparator.comparing(TimeEvent::time));

        Map<Long, Integer> activeUserCounts = new HashMap<>();

        List<AvailabilityOverlapResponse> results = new ArrayList<>();

        int index = 0;

        while (index < events.size()) {

            LocalTime currentTime = events.get(index).time();

            /*
             * Process every event that occurs at the same time.
             */
            while (index < events.size()
                    && events.get(index).time()
                            .equals(currentTime)) {

                TimeEvent event = events.get(index);

                if (event.start()) {

                    activeUserCounts.merge(
                            event.userId(),
                            1,
                            Integer::sum);

                } else {

                    activeUserCounts.computeIfPresent(
                            event.userId(),
                            (id, count) -> count <= 1
                                    ? null
                                    : count - 1);
                }

                index++;
            }

            if (index >= events.size()) {
                break;
            }

            LocalTime nextTime = events.get(index).time();

            /*
             * "Overlap" means at least two different
             * trip members are available.
             */
            if (activeUserCounts.size() >= 2
                    && nextTime.isAfter(currentTime)) {

                List<Long> availableUserIds = activeUserCounts.keySet()
                        .stream()
                        .sorted()
                        .toList();

                results.add(
                        new AvailabilityOverlapResponse(
                                date,
                                currentTime,
                                nextTime,
                                availableUserIds,
                                availableUserIds.size(),
                                totalMembers));
            }
        }

        return mergeAdjacentOverlaps(results);
    }

    private List<AvailabilityOverlapResponse> mergeAdjacentOverlaps(
            List<AvailabilityOverlapResponse> overlaps) {

        if (overlaps.isEmpty()) {
            return overlaps;
        }

        List<AvailabilityOverlapResponse> merged = new ArrayList<>();

        AvailabilityOverlapResponse current = overlaps.get(0);

        for (int i = 1; i < overlaps.size(); i++) {

            AvailabilityOverlapResponse next = overlaps.get(i);

            boolean sameUsers = current.availableUserIds()
                    .equals(next.availableUserIds());

            boolean touches = current.endTime()
                    .equals(next.startTime());

            if (sameUsers && touches) {

                current = new AvailabilityOverlapResponse(
                        current.date(),
                        current.startTime(),
                        next.endTime(),
                        current.availableUserIds(),
                        current.availableCount(),
                        current.totalMembers());

            } else {

                merged.add(current);
                current = next;
            }
        }

        merged.add(current);

        return merged;
    }

    private record TimeEvent(
            LocalTime time,
            Long userId,
            boolean start) {
    }
}