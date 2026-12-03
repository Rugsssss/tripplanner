package com.example.tripplanner.dto;

import java.time.LocalDateTime;
import java.util.List;

public record PublicProfileResponse(
        Long id,
        String name,
        String avatar,
        LocalDateTime createdAt,
        long followers,
        long following,
        List<PublicTripPreview> publicTrips) {
}
