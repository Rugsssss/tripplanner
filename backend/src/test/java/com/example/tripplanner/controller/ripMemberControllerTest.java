package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TripMemberResponse;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripMemberService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TripMemberController.class)
@AutoConfigureMockMvc(addFilters = false)
class TripMemberControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TripMemberService tripMemberService;

    @MockitoBean
    private TripAccessService tripAccessService;

    @Test
    void getTripMembers_whenTripExists_returns200AndMembers()
            throws Exception {

        Long tripId = 1L;

        TripMemberResponse member = new TripMemberResponse(
                100L,
                tripId,
                10L,
                "Kyle",
                "kyle@example.com",
                TripMemberRole.OWNER,
                LocalDateTime.of(
                        2026, 9, 6, 12, 0));

        when(tripMemberService.getTripMembers(tripId))
                .thenReturn(List.of(member));

        mockMvc.perform(
                get("/api/trips/{tripId}/members", tripId)
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id")
                        .value(100))
                .andExpect(jsonPath("$[0].tripId")
                        .value(1))
                .andExpect(jsonPath("$[0].userId")
                        .value(10))
                .andExpect(jsonPath("$[0].userName")
                        .value("Kyle"))
                .andExpect(jsonPath("$[0].userEmail")
                        .value("kyle@example.com"))
                .andExpect(jsonPath("$[0].role")
                        .value("OWNER"));
    }

    @Test
    void getTripMembers_whenNoMembers_returns200AndEmptyArray()
            throws Exception {

        Long tripId = 1L;

        when(tripMemberService.getTripMembers(tripId))
                .thenReturn(List.of());

        mockMvc.perform(
                get("/api/trips/{tripId}/members", tripId)
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void getTripMembers_whenTripDoesNotExist_returns404()
            throws Exception {

        Long tripId = 999L;

        when(tripMemberService.getTripMembers(tripId))
                .thenThrow(new TripNotFoundException(tripId));

        mockMvc.perform(
                get("/api/trips/{tripId}/members", tripId)
                        .principal(authentication()))
                .andExpect(status().isNotFound());
    }

    private Authentication authentication() {
        return new UsernamePasswordAuthenticationToken(
                "kyle@example.com",
                "unused",
                List.of());
    }

}