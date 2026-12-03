package com.example.tripplanner.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

public record AiBudgetRequest(
        @Pattern(regexp = "BUDGET|MID|LUXURY", message = "budgetLevel must be BUDGET, MID or LUXURY")
        String budgetLevel,

        @Min(value = 1, message = "travellers must be at least 1")
        @Max(value = 20, message = "travellers cannot exceed 20")
        Integer travellers) {
}
