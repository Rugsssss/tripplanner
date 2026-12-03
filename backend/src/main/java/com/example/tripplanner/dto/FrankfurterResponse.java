package com.example.tripplanner.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

// response from the Frankfurter exchange rate API, e.g.
// {"amount":1.0,"base":"JPY","date":"2026-10-20","rates":{"AUD":0.0090538}}
public record FrankfurterResponse(
        BigDecimal amount,
        String base,
        LocalDate date,
        Map<String, BigDecimal> rates) {
}
