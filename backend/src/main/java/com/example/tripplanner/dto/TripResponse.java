package com.example.tripplanner.dto;

import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TripResponse(
        Long id,
        String name,
        String destination,
        LocalDate startDate,
        LocalDate endDate,
        String description,
        String coverImageUrl,
        LocalDateTime createdAt,
        TripVisibility visibility,
        boolean featured,
        int copyCount,
        TripMemberRole viewerRole,
        boolean template,
        boolean published,
        boolean ended
) {
    public static TripResponse from(Trip trip) {
        return from(trip, null);
    }

    public static TripResponse from(Trip trip, TripMemberRole viewerRole) {
        return new TripResponse(
                trip.getId(),
                trip.getName(),
                trip.getDestination(),
                trip.getStartDate(),
                trip.getEndDate(),
                trip.getDescription(),
                trip.getCoverImageUrl(),
                trip.getCreatedAt(),
                TripVisibility.orDefault(trip.getVisibility()),
                Boolean.TRUE.equals(trip.getFeatured()),
                trip.getCopyCount() == null ? 0 : trip.getCopyCount(),
                viewerRole,
                Boolean.TRUE.equals(trip.getTemplate()),
                !Boolean.FALSE.equals(trip.getPublished()),
                trip.hasEnded()
        );
    }
}
