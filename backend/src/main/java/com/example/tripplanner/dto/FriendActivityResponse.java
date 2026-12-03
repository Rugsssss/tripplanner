package com.example.tripplanner.dto;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.UserAccount;

public record FriendActivityResponse(
        Long tripId,
        String tripName,
        String destination,
        Long ownerId,
        String ownerName,
        LocalDate startDate,
        LocalDate endDate,
        Long durationDays) {

    public static FriendActivityResponse of(Trip trip, UserAccount owner) {
        Long days = null;
        if (trip.getStartDate() != null && trip.getEndDate() != null) {
            days = ChronoUnit.DAYS.between(trip.getStartDate(), trip.getEndDate()) + 1;
        }
        return new FriendActivityResponse(
                trip.getId(),
                trip.getName(),
                trip.getDestination(),
                owner.getId(),
                owner.getName(),
                trip.getStartDate(),
                trip.getEndDate(),
                days);
    }
}
