package com.example.tripplanner.dto;

import com.example.tripplanner.model.TripVisibility;
import jakarta.validation.constraints.NotNull;

public record UpdateTripVisibilityRequest(
        @NotNull(message = "visibility is required")
        TripVisibility visibility
) {
}
