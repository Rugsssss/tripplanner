package com.example.tripplanner.dto;

import java.math.BigDecimal;

public record CurrencyConversionResponse(
        String currency,
        BigDecimal amount,
        BigDecimal exchangeRate,
        BigDecimal audAmount) {
}
