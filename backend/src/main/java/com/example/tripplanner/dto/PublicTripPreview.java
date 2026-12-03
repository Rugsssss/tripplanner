package com.example.tripplanner.dto;

import java.time.LocalDate;

public record PublicTripPreview(
        Long id,
        String name,
        String destination,
        LocalDate startDate,
        LocalDate endDate,
        String description,
        String coverImageUrl,
        int copyCount) {
}
