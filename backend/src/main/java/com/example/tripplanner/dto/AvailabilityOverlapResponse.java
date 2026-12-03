package com.example.tripplanner.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record AvailabilityOverlapResponse(
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        List<Long> availableUserIds,
        int availableCount,
        int totalMembers) {
}