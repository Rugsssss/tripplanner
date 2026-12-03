package com.example.tripplanner.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record CreateTripItemRequest(

        @NotBlank(message = "title is required")
        @Size(max = 255, message = "title must be at most 255 characters")
        String title,

        @NotBlank(message = "itemType is required")
        @Size(max = 100, message = "itemType must be at most 100 characters")
        String itemType,

        @Size(max = 255, message = "location must be at most 255 characters")
        String location,

        @NotNull(message = "itemDate is required")
        LocalDate itemDate,

        LocalTime itemTime,

        @Size(max = 1000, message = "notes must be at most 1000 characters")
        String notes,

        @DecimalMin(value = "0.0", inclusive = true,
                message = "estimatedCost cannot be negative")
        BigDecimal estimatedCost,

        @Min(value = 15, message = "durationMinutes must be at least 15")
        @Max(value = 1440, message = "durationMinutes cannot exceed 1440")
        Integer durationMinutes,

        // Only web links, so a javascript: URL can never end up in an href.
        @Size(max = 1000, message = "bookingUrl must be at most 1000 characters")
        @Pattern(regexp = "^https?://\\S+$",
                flags = Pattern.Flag.CASE_INSENSITIVE,
                message = "bookingUrl must be a link starting with http:// or https://")
        String bookingUrl
) {
    // Keeps all existing tests/callers that still use the original seven-field DTO compiling.
    public CreateTripItemRequest(
            String title,
            String itemType,
            String location,
            LocalDate itemDate,
            LocalTime itemTime,
            String notes,
            BigDecimal estimatedCost) {
        this(title, itemType, location, itemDate, itemTime, notes, estimatedCost, null, null);
    }

    // Same for callers written before bookingUrl was added.
    public CreateTripItemRequest(
            String title,
            String itemType,
            String location,
            LocalDate itemDate,
            LocalTime itemTime,
            String notes,
            BigDecimal estimatedCost,
            Integer durationMinutes) {
        this(title, itemType, location, itemDate, itemTime, notes, estimatedCost,
                durationMinutes, null);
    }
}
