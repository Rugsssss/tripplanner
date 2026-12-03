package com.example.tripplanner.dto;

import java.math.BigDecimal;

public record ExpenseBalanceResponse(
        Long userId,
        String userName,
        String userEmail,
        BigDecimal totalPaid,
        BigDecimal totalOwed,
        BigDecimal netBalance) {
}