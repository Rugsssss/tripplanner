package com.example.tripplanner.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AiItineraryRequest(
        @Size(max = 500, message = "interests must be at most 500 characters")
        String interests,

        @Pattern(regexp = "RELAXED|BALANCED|PACKED", message = "pace must be RELAXED, BALANCED or PACKED")
        String pace,

        @Pattern(regexp = "BUDGET|MID|LUXURY", message = "budgetLevel must be BUDGET, MID or LUXURY")
        String budgetLevel) {
}
