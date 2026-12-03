package com.example.tripplanner.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * AI cost estimate for a trip. The per-category figures come from the model;
 * every total is calculated by the backend, and plannedSoFar is the sum of the
 * trip's own item costs.
 */
public record AiBudgetResponse(
        String currency,
        String budgetLevel,
        int travellers,
        int days,
        Breakdown perPersonPerDay,
        BigDecimal perPersonPerDayTotal,
        BigDecimal tripTotal,
        BigDecimal plannedSoFar,
        List<String> tips) {

    public record Breakdown(
            BigDecimal accommodation,
            BigDecimal food,
            BigDecimal transport,
            BigDecimal activities) {
    }
}
