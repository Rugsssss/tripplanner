package com.example.tripplanner.dto;

import java.time.LocalDateTime;

public record TripAnnouncementResponse(
        Long id,
        Long tripId,
        Long createdById,
        String title,
        String content,
        LocalDateTime createdAt
) {
}
