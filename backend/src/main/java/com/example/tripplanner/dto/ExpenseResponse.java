package com.example.tripplanner.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ExpenseResponse(
        Long id,
        Long tripId,
        String title,
        // in AUD; originalAmount is what was paid in `currency`
        BigDecimal totalAmount,
        String currency,
        BigDecimal originalAmount,
        BigDecimal exchangeRate,
        Long paidByUserId,
        String paidByUserName,
        Long createdByUserId,
        String createdByUserName,
        LocalDate expenseDate,
        String notes,
        LocalDateTime createdAt,
        List<ExpenseSplitResponse> splits,
        Long tripItemId) {

    // Keeps callers written before tripItemId was added compiling.
    public ExpenseResponse(
            Long id,
            Long tripId,
            String title,
            BigDecimal totalAmount,
            String currency,
            BigDecimal originalAmount,
            BigDecimal exchangeRate,
            Long paidByUserId,
            String paidByUserName,
            Long createdByUserId,
            String createdByUserName,
            LocalDate expenseDate,
            String notes,
            LocalDateTime createdAt,
            List<ExpenseSplitResponse> splits) {
        this(id, tripId, title, totalAmount, currency, originalAmount,
                exchangeRate, paidByUserId, paidByUserName, createdByUserId,
                createdByUserName, expenseDate, notes, createdAt, splits, null);
    }
}