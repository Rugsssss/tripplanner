package com.example.tripplanner.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;

// A null budget clears it.
public record UpdateTripBudgetRequest(

        @DecimalMin(value = "0.0", inclusive = true,
                message = "budget cannot be negative")
        @Digits(integer = 10, fraction = 2,
                message = "budget must have at most 2 decimal places")
        BigDecimal budget
) {
}
