package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateTripInvitationRequest;
import com.example.tripplanner.dto.TripInvitationResponse;
import com.example.tripplanner.exception.TripInvitationNotFoundException;
import com.example.tripplanner.model.TripInvitationStatus;
import com.example.tripplanner.service.TripInvitationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TripInvitationController.class)
@AutoConfigureMockMvc(addFilters = false)
class TripInvitationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private TripInvitationService tripInvitationService;

    @Test
    void createInvitation_withValidRequest_returns201()
            throws Exception {

        Authentication authentication = authentication(
                "kyle@example.com");

        CreateTripInvitationRequest request = new CreateTripInvitationRequest(20L);

        TripInvitationResponse response = response(
                100L,
                TripInvitationStatus.PENDING);

        when(tripInvitationService.createInvitation(
                eq(1L),
                eq("kyle@example.com"),
                any(CreateTripInvitationRequest.class)))
                .thenReturn(response);

        mockMvc.perform(
                post("/api/invitations/trips/{tripId}", 1L)
                        .principal(authentication)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        request)))
                .andExpect(status().isCreated())
                .andExpect(header().string(
                        "Location",
                        "/api/invitations/100"))
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.tripId").value(1))
                .andExpect(jsonPath("$.tripName")
                        .value("Tokyo"))
                .andExpect(jsonPath("$.status")
                        .value("PENDING"));
    }

    @Test
    void createInvitation_withoutInviteeId_returns400()
            throws Exception {

        Authentication authentication = authentication("kyle@example.com");

        mockMvc.perform(
                post("/api/invitations/trips/{tripId}", 1L)
                        .principal(authentication)
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getMyInvitations_returns200AndInvitations()
            throws Exception {

        Authentication authentication = authentication("mia@example.com");

        when(tripInvitationService.getMyInvitations(
                "mia@example.com"))
                .thenReturn(List.of(
                        response(
                                100L,
                                TripInvitationStatus.PENDING)));

        mockMvc.perform(
                get("/api/invitations/me")
                        .principal(authentication))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id")
                        .value(100))
                .andExpect(jsonPath("$[0].status")
                        .value("PENDING"));
    }

    @Test
    void acceptInvitation_returns200AndAcceptedInvitation()
            throws Exception {

        Authentication authentication = authentication("mia@example.com");

        when(tripInvitationService.acceptInvitation(
                100L,
                "mia@example.com"))
                .thenReturn(
                        response(
                                100L,
                                TripInvitationStatus.ACCEPTED));

        mockMvc.perform(
                post("/api/invitations/{id}/accept", 100L)
                        .principal(authentication))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status")
                        .value("ACCEPTED"));
    }

    @Test
    void declineInvitation_returns200AndDeclinedInvitation()
            throws Exception {

        Authentication authentication = authentication("mia@example.com");

        when(tripInvitationService.declineInvitation(
                100L,
                "mia@example.com"))
                .thenReturn(
                        response(
                                100L,
                                TripInvitationStatus.DECLINED));

        mockMvc.perform(
                post("/api/invitations/{id}/decline", 100L)
                        .principal(authentication))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status")
                        .value("DECLINED"));
    }

    @Test
    void acceptInvitation_whenNotFound_returns404()
            throws Exception {

        Authentication authentication = authentication("mia@example.com");

        when(tripInvitationService.acceptInvitation(
                999L,
                "mia@example.com"))
                .thenThrow(
                        new TripInvitationNotFoundException(999L));

        mockMvc.perform(
                post("/api/invitations/{id}/accept", 999L)
                        .principal(authentication))
                .andExpect(status().isNotFound());
    }

    private Authentication authentication(String email) {
        return new UsernamePasswordAuthenticationToken(
                email,
                "unused",
                List.of());
    }

    private TripInvitationResponse response(
            Long id,
            TripInvitationStatus status) {
        return new TripInvitationResponse(
                id,
                1L,
                "Tokyo",
                10L,
                "Kyle",
                20L,
                "Mia",
                "mia@example.com",
                status,
                LocalDateTime.of(
                        2026, 9, 6, 20, 0),
                status == TripInvitationStatus.PENDING
                        ? null
                        : LocalDateTime.of(
                                2026, 9, 6, 21, 0));
    }
}