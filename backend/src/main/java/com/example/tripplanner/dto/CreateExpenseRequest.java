package com.example.tripplanner.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// totalAmount is in `currency` (AUD when left out) and gets converted to AUD on save
public record CreateExpenseRequest(

        @NotBlank(message = "title is required") @Size(max = 255, message = "title must be at most 255 characters") String title,

        @NotNull(message = "totalAmount is required") @DecimalMin(value = "0.01", message = "totalAmount must be greater than 0") BigDecimal totalAmount,

        @NotNull(message = "paidByUserId is required") Long paidByUserId,

        @NotEmpty(message = "participantUserIds must not be empty") List<Long> participantUserIds,

        LocalDate expenseDate,

        @Size(max = 1000, message = "notes must be at most 1000 characters") String notes,

        @Pattern(regexp = "[A-Za-z]{3}", message = "currency must be a 3-letter code like JPY") String currency,

        // Optional: the activity this expense pays for.
        Long tripItemId

) {
    // Keeps callers written before tripItemId was added compiling.
    public CreateExpenseRequest(
            String title,
            BigDecimal totalAmount,
            Long paidByUserId,
            List<Long> participantUserIds,
            LocalDate expenseDate,
            String notes,
            String currency) {
        this(title, totalAmount, paidByUserId, participantUserIds, expenseDate, notes, currency, null);
    }
}