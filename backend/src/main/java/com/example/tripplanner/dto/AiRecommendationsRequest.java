package com.example.tripplanner.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AiRecommendationsRequest(
        @NotBlank(message = "category is required")
        @Pattern(regexp = "FOOD|SIGHTS", message = "category must be FOOD or SIGHTS")
        String category,

        @Size(max = 300, message = "query must be at most 300 characters")
        String query) {
}
