package com.example.tripplanner.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record TripItemResponse(
        Long id,
        Long tripId,
        String title,
        String itemType,
        String location,
        LocalDate itemDate,
        LocalTime itemTime,
        String notes,
        BigDecimal estimatedCost,
        Integer durationMinutes,
        LocalDateTime createdAt,
        String bookingUrl
) {
    // Backwards-compatible constructor for the existing controller/service tests.
    public TripItemResponse(
            Long id,
            Long tripId,
            String title,
            String itemType,
            String location,
            LocalDate itemDate,
            LocalTime itemTime,
            String notes,
            BigDecimal estimatedCost,
            LocalDateTime createdAt) {
        this(
                id,
                tripId,
                title,
                itemType,
                location,
                itemDate,
                itemTime,
                notes,
                estimatedCost,
                null,
                createdAt,
                null);
    }
}
