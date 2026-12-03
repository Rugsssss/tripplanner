package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateExpenseRequest;
import com.example.tripplanner.dto.ExpenseResponse;
import com.example.tripplanner.service.ExpenseService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.tripplanner.dto.UpdateExpenseRequest;
import com.example.tripplanner.dto.ExpenseBalanceResponse;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PostMapping("/trips/{tripId}")
    public ResponseEntity<ExpenseResponse> createExpense(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateExpenseRequest request,
            Authentication authentication) {

        ExpenseResponse response = expenseService.createExpense(
                tripId,
                authentication.getName(),
                request);

        URI location = URI.create("/api/expenses/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @PostMapping("/trips/{tripId}/items/{itemId}")
    public ResponseEntity<ExpenseResponse> logTripItemExpense(
            @PathVariable Long tripId,
            @PathVariable Long itemId,
            Authentication authentication) {

        ExpenseResponse response = expenseService.logTripItemExpense(
                tripId,
                itemId,
                authentication.getName());

        URI location = URI.create("/api/expenses/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/trips/{tripId}")
    public ResponseEntity<List<ExpenseResponse>> getTripExpenses(
            @PathVariable Long tripId,
            Authentication authentication) {

        return ResponseEntity.ok(
                expenseService.getTripExpenses(
                        tripId,
                        authentication.getName()));
    }

    @PutMapping("/{expenseId}")
    public ResponseEntity<ExpenseResponse> updateExpense(
            @PathVariable Long expenseId,
            @Valid @RequestBody UpdateExpenseRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                expenseService.updateExpense(
                        expenseId,
                        authentication.getName(),
                        request));
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long expenseId,
            Authentication authentication) {

        expenseService.deleteExpense(
                expenseId,
                authentication.getName());

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/trips/{tripId}/balances")
    public ResponseEntity<List<ExpenseBalanceResponse>> getTripBalances(
            @PathVariable Long tripId,
            Authentication authentication) {

        return ResponseEntity.ok(
                expenseService.getTripBalances(
                        tripId,
                        authentication.getName()));
    }
}