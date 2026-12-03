package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TripBudgetResponse;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMembershipRequiredException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripBudgetService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TripBudgetController.class)
@AutoConfigureMockMvc(addFilters = false)
class TripBudgetControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TripBudgetService tripBudgetService;

    @MockitoBean
    private TripAccessService tripAccessService;

    @Test
    void getBudget_forMember_returns200() throws Exception {
        TripMember member = memberOf(trip());

        when(tripAccessService.requireMember(1L, "kyle@example.com"))
                .thenReturn(member);
        when(tripBudgetService.getBudget(member.getTrip()))
                .thenReturn(new TripBudgetResponse(
                        new BigDecimal("1000.00"),
                        new BigDecimal("520.00"),
                        new BigDecimal("30.00"),
                        new BigDecimal("450.00")));

        mockMvc.perform(get("/api/trips/{tripId}/budget", 1L)
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budget").value(1000.00))
                .andExpect(jsonPath("$.spent").value(520.00))
                .andExpect(jsonPath("$.upcoming").value(30.00))
                .andExpect(jsonPath("$.remaining").value(450.00));
    }

    @Test
    void getBudget_forNonMember_returns403() throws Exception {
        when(tripAccessService.requireMember(1L, "kyle@example.com"))
                .thenThrow(new TripMembershipRequiredException());

        mockMvc.perform(get("/api/trips/{tripId}/budget", 1L)
                        .principal(authentication()))
                .andExpect(status().isForbidden());
    }

    @Test
    void updateBudget_forOwner_returns200() throws Exception {
        TripMember owner = memberOf(trip());

        when(tripAccessService.requireOwner(1L, "kyle@example.com"))
                .thenReturn(owner);
        when(tripBudgetService.updateBudget(
                owner.getTrip(),
                new BigDecimal("800.00")))
                .thenReturn(new TripBudgetResponse(
                        new BigDecimal("800.00"),
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        new BigDecimal("800.00")));

        mockMvc.perform(put("/api/trips/{tripId}/budget", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"budget\": 800.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budget").value(800.00));
    }

    @Test
    void updateBudget_whenTripHasEnded_returns409() throws Exception {
        TripMember owner = memberOf(trip());

        when(tripAccessService.requireOwner(1L, "kyle@example.com"))
                .thenReturn(owner);
        when(tripBudgetService.updateBudget(
                owner.getTrip(),
                new BigDecimal("800.00")))
                .thenThrow(new TripEndedException());

        mockMvc.perform(put("/api/trips/{tripId}/budget", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"budget\": 800.00}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.trip").value("This trip has ended and is now read-only"));
    }

    @Test
    void updateBudget_withNegativeBudget_returns400() throws Exception {
        mockMvc.perform(put("/api/trips/{tripId}/budget", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"budget\": -5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.budget").exists());

        verify(tripBudgetService, never()).updateBudget(any(), any());
    }

    private Trip trip() {
        Trip trip = new Trip();
        trip.setId(1L);
        return trip;
    }

    private TripMember memberOf(Trip trip) {
        TripMember member = new TripMember();
        member.setTrip(trip);
        return member;
    }

    private Authentication authentication() {
        return new UsernamePasswordAuthenticationToken(
                "kyle@example.com",
                "unused",
                List.of());
    }
}
