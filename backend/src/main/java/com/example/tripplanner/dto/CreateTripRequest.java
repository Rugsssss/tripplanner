package com.example.tripplanner.dto;

import com.example.tripplanner.model.TripVisibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateTripRequest(

        @NotBlank(message = "name is required")
        @Size(max = 255, message = "name must be at most 255 characters")
        String name,

        @NotBlank(message = "destination is required")
        @Size(max = 255, message = "destination must be at most 255 characters")
        String destination,

        @NotNull(message = "startDate is required")
        LocalDate startDate,

        @NotNull(message = "endDate is required")
        LocalDate endDate,

        @Size(max = 2000, message = "description must be at most 2000 characters")
        String description,

        @Size(max = 512, message = "coverImageUrl must be at most 512 characters")
        String coverImageUrl,

        TripVisibility visibility
) {
    public CreateTripRequest(
            String name,
            String destination,
            LocalDate startDate,
            LocalDate endDate,
            String description,
            String coverImageUrl) {
        this(name, destination, startDate, endDate, description, coverImageUrl, TripVisibility.PRIVATE);
    }
}
