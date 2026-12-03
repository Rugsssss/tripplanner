package com.example.tripplanner.dto;

import java.math.BigDecimal;

/**
 * budget    - the owner's limit, or null if none is set
 * spent     - total of all logged expenses
 * upcoming  - estimated costs of activities not yet logged as expenses
 * remaining - budget minus spent and upcoming, or null without a budget
 */
public record TripBudgetResponse(
        BigDecimal budget,
        BigDecimal spent,
        BigDecimal upcoming,
        BigDecimal remaining
) {
}
