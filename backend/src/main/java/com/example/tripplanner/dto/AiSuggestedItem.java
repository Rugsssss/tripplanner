package com.example.tripplanner.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * An AI-suggested trip item, already cleaned up to fit CreateTripItemRequest.
 * itemDate is null for recommendations, which the user schedules themselves.
 * wikipediaTitle, when present, is only used by the frontend to find a photo.
 */
public record AiSuggestedItem(
        String title,
        String itemType,
        String location,
        LocalDate itemDate,
        LocalTime itemTime,
        Integer durationMinutes,
        BigDecimal estimatedCost,
        String notes,
        String wikipediaTitle) {
}
