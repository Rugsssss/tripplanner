package com.example.tripplanner.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record AvailabilityResponse(
        Long id,
        Long tripId,
        Long userId,
        String userName,
        String userEmail,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        LocalDateTime createdAt) {
}