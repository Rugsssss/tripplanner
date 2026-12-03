package com.example.tripplanner.dto;

import java.math.BigDecimal;

public record ExpenseSplitResponse(
        Long id,
        Long userId,
        String userName,
        String userEmail,
        BigDecimal amount) {
}