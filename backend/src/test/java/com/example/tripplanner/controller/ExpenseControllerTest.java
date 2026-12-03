package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateExpenseRequest;
import com.example.tripplanner.dto.ExpenseBalanceResponse;
import com.example.tripplanner.dto.ExpenseResponse;
import com.example.tripplanner.dto.ExpenseSplitResponse;
import com.example.tripplanner.dto.UpdateExpenseRequest;
import com.example.tripplanner.exception.ExpenseAccessDeniedException;
import com.example.tripplanner.exception.ExpenseNotFoundException;
import com.example.tripplanner.service.ExpenseService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ExpenseController.class)
@AutoConfigureMockMvc(addFilters = false)
class ExpenseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ExpenseService expenseService;

    @Test
    void createExpense_withValidRequest_returns201()
            throws Exception {

        when(expenseService.createExpense(
                eq(1L),
                eq("kyle@test.com"),
                any(CreateExpenseRequest.class))).thenReturn(sampleResponse());

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L, 2L),
                LocalDate.of(2026, 10, 2),
                "Tokyo hotel",
                null);

        mockMvc.perform(
                post("/api/expenses/trips/1")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isCreated())
                .andExpect(
                        header().string(
                                "Location",
                                "/api/expenses/10"))
                .andExpect(
                        jsonPath("$.id").value(10))
                .andExpect(
                        jsonPath("$.title")
                                .value("Hotel"))
                .andExpect(
                        jsonPath("$.paidByUserId")
                                .value(1))
                .andExpect(
                        jsonPath("$.createdByUserId")
                                .value(1))
                .andExpect(
                        jsonPath("$.splits")
                                .isArray());
    }

    @Test
    void logTripItemExpense_returns201WithLocation()
            throws Exception {

        when(expenseService.logTripItemExpense(
                1L,
                5L,
                "kyle@test.com")).thenReturn(sampleResponse());

        mockMvc.perform(
                post("/api/expenses/trips/1/items/5")
                        .principal(authentication()))
                .andExpect(status().isCreated())
                .andExpect(
                        header().string(
                                "Location",
                                "/api/expenses/10"))
                .andExpect(
                        jsonPath("$.id").value(10));
    }

    @Test
    void createExpense_withBlankTitle_returns400()
            throws Exception {

        CreateExpenseRequest request = new CreateExpenseRequest(
                "",
                new BigDecimal("100.00"),
                1L,
                List.of(1L),
                LocalDate.of(2026, 10, 2),
                null,
                null);

        mockMvc.perform(
                post("/api/expenses/trips/1")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.title").exists());
    }

    @Test
    void createExpense_withEmptyParticipants_returns400()
            throws Exception {

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("100.00"),
                1L,
                List.of(),
                LocalDate.of(2026, 10, 2),
                null,
                null);

        mockMvc.perform(
                post("/api/expenses/trips/1")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.participantUserIds")
                                .exists());
    }

    @Test
    void createExpense_withMalformedCurrency_returns400()
            throws Exception {

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("100.00"),
                1L,
                List.of(1L),
                LocalDate.of(2026, 10, 2),
                null,
                "YEN1");

        mockMvc.perform(
                post("/api/expenses/trips/1")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.currency").exists());
    }

    @Test
    void getTripExpenses_returns200()
            throws Exception {

        when(expenseService.getTripExpenses(
                1L,
                "kyle@test.com")).thenReturn(
                        List.of(sampleResponse()));

        mockMvc.perform(
                get("/api/expenses/trips/1")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$").isArray())
                .andExpect(
                        jsonPath("$[0].id")
                                .value(10))
                .andExpect(
                        jsonPath("$[0].splits")
                                .isArray());
    }

    @Test
    void getTripBalances_returns200()
            throws Exception {

        ExpenseBalanceResponse balance = new ExpenseBalanceResponse(
                1L,
                "Kyle",
                "kyle@test.com",
                new BigDecimal("600.00"),
                new BigDecimal("200.00"),
                new BigDecimal("400.00"));

        when(expenseService.getTripBalances(
                1L,
                "kyle@test.com")).thenReturn(
                        List.of(balance));

        mockMvc.perform(
                get(
                        "/api/expenses/trips/1/balances")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$[0].userId")
                                .value(1))
                .andExpect(
                        jsonPath("$[0].netBalance")
                                .value(400.0));
    }

    @Test
    void updateExpense_withValidRequest_returns200()
            throws Exception {

        when(expenseService.updateExpense(
                eq(10L),
                eq("kyle@test.com"),
                any(UpdateExpenseRequest.class))).thenReturn(sampleResponse());

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L, 2L),
                LocalDate.of(2026, 10, 2),
                "Updated",
                null);

        mockMvc.perform(
                put("/api/expenses/10")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.id").value(10));
    }

    @Test
    void updateExpense_whenNotAllowed_returns403()
            throws Exception {

        when(expenseService.updateExpense(
                eq(10L),
                eq("kyle@test.com"),
                any(UpdateExpenseRequest.class))).thenThrow(
                        new ExpenseAccessDeniedException());

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L),
                LocalDate.of(2026, 10, 2),
                null,
                null);

        mockMvc.perform(
                put("/api/expenses/10")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isForbidden())
                .andExpect(
                        jsonPath("$.expense")
                                .exists());
    }

    @Test
    void deleteExpense_returns204()
            throws Exception {

        doNothing()
                .when(expenseService)
                .deleteExpense(
                        10L,
                        "kyle@test.com");

        mockMvc.perform(
                delete("/api/expenses/10")
                        .principal(authentication()))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteExpense_whenNotFound_returns404()
            throws Exception {

        doThrow(
                new ExpenseNotFoundException(99L))
                .when(expenseService)
                .deleteExpense(
                        99L,
                        "kyle@test.com");

        mockMvc.perform(
                delete("/api/expenses/99")
                        .principal(authentication()))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.expense")
                                .exists());
    }

    private Authentication authentication() {
        return new UsernamePasswordAuthenticationToken(
                "kyle@test.com",
                "unused",
                List.of());
    }

    private ExpenseResponse sampleResponse() {

        ExpenseSplitResponse split1 = new ExpenseSplitResponse(
                1L,
                1L,
                "Kyle",
                "kyle@test.com",
                new BigDecimal("300.00"));

        ExpenseSplitResponse split2 = new ExpenseSplitResponse(
                2L,
                2L,
                "Mia",
                "mia@test.com",
                new BigDecimal("300.00"));

        return new ExpenseResponse(
                10L,
                1L,
                "Hotel",
                new BigDecimal("600.00"),
                "AUD",
                new BigDecimal("600.00"),
                BigDecimal.ONE,
                1L,
                "Kyle",
                1L,
                "Kyle",
                LocalDate.of(2026, 10, 2),
                "Tokyo hotel",
                LocalDateTime.of(
                        2026, 9, 7, 12, 0),
                List.of(split1, split2));
    }
}