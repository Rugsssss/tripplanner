package com.example.tripplanner.controller;

import com.example.tripplanner.dto.AiBudgetRequest;
import com.example.tripplanner.dto.AiBudgetResponse;
import com.example.tripplanner.dto.AiItineraryRequest;
import com.example.tripplanner.dto.AiItineraryResponse;
import com.example.tripplanner.dto.AiSuggestedItem;
import com.example.tripplanner.dto.AiTripDraftResponse;
import com.example.tripplanner.exception.AiRateLimitedException;
import com.example.tripplanner.exception.AiUnavailableException;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.service.AiPlannerService;
import com.example.tripplanner.service.AiRateLimiter;
import com.example.tripplanner.service.TripAccessService;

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
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AiPlannerController.class)
@AutoConfigureMockMvc(addFilters = false)
class AiPlannerControllerTest {

        private static final String EMAIL = "alice@example.com";

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @MockitoBean
        private AiPlannerService aiPlannerService;

        @MockitoBean
        private TripAccessService tripAccessService;

        @MockitoBean
        private AiRateLimiter aiRateLimiter;

        @Test
        void status_reportsWhetherAiIsConfigured() throws Exception {
                when(aiPlannerService.isEnabled()).thenReturn(true);

                mockMvc.perform(get("/api/ai/status").principal(authentication()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.enabled").value(true));
        }

        @Test
        void tripDraft_returnsFormSuggestions() throws Exception {
                when(aiPlannerService.draftTrip(any())).thenReturn(new AiTripDraftResponse(
                                "Here is a starting point", "Tokyo adventure", "Tokyo, Japan",
                                "2027-04-05", "2027-04-10", "Food and anime"));
                mockMvc.perform(post("/api/ai/trip-draft")
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"message\":\"Tokyo in April 2027\"}"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.destination").value("Tokyo, Japan"));

                verify(aiRateLimiter).check(EMAIL);
        }

        @Test
        void tripDraft_rejectsBlankPrompt() throws Exception {
                mockMvc.perform(post("/api/ai/trip-draft")
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"message\":\" \"}"))
                                .andExpect(status().isBadRequest());
                verifyNoInteractions(aiPlannerService, aiRateLimiter);
        }

        @Test
        void draftItinerary_forMember_returnsSuggestions() throws Exception {
                Trip trip = memberOf(1L);
                when(aiPlannerService.draftItinerary(any(), any())).thenReturn(new AiItineraryResponse(
                                "Two easy days.", "AUD",
                                List.of(new AiSuggestedItem("Kinkaku-ji", "Attraction", "Kita, Kyoto",
                                                LocalDate.of(2099, 4, 1), LocalTime.of(9, 0), 90,
                                                new BigDecimal("8.00"), "Go early.", "Kinkaku-ji"))));

                mockMvc.perform(post("/api/trips/{tripId}/ai/itinerary", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                                new AiItineraryRequest("temples", "RELAXED", "MID"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.items[0].title").value("Kinkaku-ji"))
                                .andExpect(jsonPath("$.items[0].itemDate").value("2099-04-01"))
                                .andExpect(jsonPath("$.items[0].wikipediaTitle").value("Kinkaku-ji"));

                verify(aiRateLimiter).check(EMAIL);
                verify(aiPlannerService).draftItinerary(trip, new AiItineraryRequest("temples", "RELAXED", "MID"));
        }

        @Test
        void draftItinerary_withUnknownPace_returns400WithoutCallingAi() throws Exception {
                mockMvc.perform(post("/api/trips/{tripId}/ai/itinerary", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"pace\": \"ZOOM\"}"))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.pace").exists());

                verifyNoInteractions(aiPlannerService, aiRateLimiter);
        }

        @Test
        void recommend_forNonMember_returns403WithoutUsingTheirAllowance() throws Exception {
                when(tripAccessService.requireMember(1L, EMAIL))
                                .thenThrow(new TripMemberAccessDeniedException("You must be a member of this trip"));

                mockMvc.perform(post("/api/trips/{tripId}/ai/recommendations", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"category\": \"FOOD\"}"))
                                .andExpect(status().isForbidden());

                verifyNoInteractions(aiPlannerService, aiRateLimiter);
        }

        @Test
        void estimateBudget_overTheLimit_returns429WithAMessage() throws Exception {
                memberOf(1L);
                doThrow(new AiRateLimitedException("Please wait a minute and try again."))
                                .when(aiRateLimiter).check(EMAIL);

                mockMvc.perform(post("/api/trips/{tripId}/ai/budget", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(new AiBudgetRequest("MID", 2))))
                                .andExpect(status().isTooManyRequests())
                                .andExpect(jsonPath("$.ai").value("Please wait a minute and try again."));

                verifyNoInteractions(aiPlannerService);
        }

        @Test
        void estimateBudget_whenGeminiIsDown_returns503WithAMessage() throws Exception {
                memberOf(1L);
                when(aiPlannerService.estimateBudget(any(), any()))
                                .thenThrow(new AiUnavailableException("The AI planner is busy right now."));

                mockMvc.perform(post("/api/trips/{tripId}/ai/budget", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(new AiBudgetRequest("MID", 2))))
                                .andExpect(status().isServiceUnavailable())
                                .andExpect(jsonPath("$.ai").value("The AI planner is busy right now."));
        }

        @Test
        void estimateBudget_returnsTotals() throws Exception {
                memberOf(1L);
                when(aiPlannerService.estimateBudget(any(), any())).thenReturn(new AiBudgetResponse(
                                "AUD", "MID", 2, 3,
                                new AiBudgetResponse.Breakdown(new BigDecimal("100"), new BigDecimal("50"),
                                                new BigDecimal("15"), new BigDecimal("20")),
                                new BigDecimal("185"), new BigDecimal("1110"), new BigDecimal("40"),
                                List.of("Buy a bus pass.")));

                mockMvc.perform(post("/api/trips/{tripId}/ai/budget", 1L)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(new AiBudgetRequest("MID", 2))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.tripTotal").value(1110))
                                .andExpect(jsonPath("$.tips[0]").value("Buy a bus pass."));
        }

        private Trip memberOf(Long tripId) {
                Trip trip = new Trip();
                trip.setId(tripId);
                TripMember membership = new TripMember();
                membership.setTrip(trip);
                when(tripAccessService.requireMember(tripId, EMAIL)).thenReturn(membership);
                return trip;
        }

        private Authentication authentication() {
                return new UsernamePasswordAuthenticationToken(EMAIL, null, List.of());
        }
}
