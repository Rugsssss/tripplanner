package com.example.tripplanner.controller;

import com.example.tripplanner.dto.AvailabilityOverlapResponse;
import com.example.tripplanner.dto.AvailabilityResponse;
import com.example.tripplanner.dto.CreateAvailabilityRequest;
import com.example.tripplanner.dto.UpdateAvailabilityRequest;
import com.example.tripplanner.exception.AvailabilityAccessDeniedException;
import com.example.tripplanner.exception.AvailabilityNotFoundException;
import com.example.tripplanner.service.AvailabilityService;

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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AvailabilityController.class)
@AutoConfigureMockMvc(addFilters = false)
class AvailabilityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AvailabilityService availabilityService;

    @Test
    void createAvailability_withValidRequest_returns201()
            throws Exception {

        AvailabilityResponse response = sampleResponse();

        when(availabilityService.createAvailability(
                eq(1L),
                eq("kyle@test.com"),
                any(CreateAvailabilityRequest.class))).thenReturn(response);

        CreateAvailabilityRequest request = new CreateAvailabilityRequest(
                LocalDate.of(2026, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0));

        mockMvc.perform(
                post("/api/availability/trips/1")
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
                                "/api/availability/10"))
                .andExpect(
                        jsonPath("$.id").value(10))
                .andExpect(
                        jsonPath("$.tripId").value(1))
                .andExpect(
                        jsonPath("$.userId").value(1))
                .andExpect(
                        jsonPath("$.startTime")
                                .value("10:00:00"))
                .andExpect(
                        jsonPath("$.endTime")
                                .value("14:00:00"));
    }

    @Test
    void createAvailability_withMissingDate_returns400()
            throws Exception {

        String request = """
                {
                  "startTime": "10:00",
                  "endTime": "14:00"
                }
                """;

        mockMvc.perform(
                post("/api/availability/trips/1")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.date").exists());
    }

    @Test
    void getTripAvailability_returns200()
            throws Exception {

        when(availabilityService
                .getTripAvailability(
                        1L,
                        "kyle@test.com"))
                .thenReturn(
                        List.of(sampleResponse()));

        mockMvc.perform(
                get("/api/availability/trips/1")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$").isArray())
                .andExpect(
                        jsonPath("$[0].id").value(10))
                .andExpect(
                        jsonPath("$[0].userName")
                                .value("Kyle"));
    }

    @Test
    void updateAvailability_withValidRequest_returns200()
            throws Exception {

        AvailabilityResponse response = new AvailabilityResponse(
                10L,
                1L,
                1L,
                "Kyle",
                "kyle@test.com",
                LocalDate.of(2026, 10, 3),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0),
                LocalDateTime.of(
                        2026, 9, 7, 10, 0));

        when(availabilityService
                .updateAvailability(
                        eq(10L),
                        eq("kyle@test.com"),
                        any(UpdateAvailabilityRequest.class)))
                .thenReturn(response);

        UpdateAvailabilityRequest request = new UpdateAvailabilityRequest(
                LocalDate.of(2026, 10, 3),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0));

        mockMvc.perform(
                put("/api/availability/10")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.id").value(10))
                .andExpect(
                        jsonPath("$.startTime")
                                .value("12:00:00"))
                .andExpect(
                        jsonPath("$.endTime")
                                .value("16:00:00"));
    }

    @Test
    void deleteAvailability_returns204()
            throws Exception {

        doNothing()
                .when(availabilityService)
                .deleteAvailability(
                        10L,
                        "kyle@test.com");

        mockMvc.perform(
                delete("/api/availability/10")
                        .principal(authentication()))
                .andExpect(status().isNoContent());
    }

    @Test
    void getTripOverlaps_returnsCalculatedOverlap()
            throws Exception {

        AvailabilityOverlapResponse overlap = new AvailabilityOverlapResponse(
                LocalDate.of(2026, 10, 2),
                LocalTime.of(13, 0),
                LocalTime.of(16, 0),
                List.of(1L, 2L, 3L),
                3,
                3);

        when(availabilityService
                .getTripOverlaps(
                        1L,
                        "kyle@test.com"))
                .thenReturn(List.of(overlap));

        mockMvc.perform(
                get(
                        "/api/availability/trips/1/overlaps")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$").isArray())
                .andExpect(
                        jsonPath("$[0].date")
                                .value("2026-10-02"))
                .andExpect(
                        jsonPath("$[0].startTime")
                                .value("13:00:00"))
                .andExpect(
                        jsonPath("$[0].endTime")
                                .value("16:00:00"))
                .andExpect(
                        jsonPath("$[0].availableCount")
                                .value(3))
                .andExpect(
                        jsonPath("$[0].totalMembers")
                                .value(3))
                .andExpect(
                        jsonPath(
                                "$[0].availableUserIds[0]").value(1));
    }

    @Test
    void updateAvailability_whenNotOwner_returns403()
            throws Exception {

        when(availabilityService
                .updateAvailability(
                        eq(10L),
                        eq("kyle@test.com"),
                        any(UpdateAvailabilityRequest.class)))
                .thenThrow(
                        new AvailabilityAccessDeniedException());

        UpdateAvailabilityRequest request = new UpdateAvailabilityRequest(
                LocalDate.of(2026, 10, 2),
                LocalTime.of(12, 0),
                LocalTime.of(16, 0));

        mockMvc.perform(
                put("/api/availability/10")
                        .principal(authentication())
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper
                                        .writeValueAsString(
                                                request)))
                .andExpect(status().isForbidden())
                .andExpect(
                        jsonPath("$.availability")
                                .exists());
    }

    @Test
    void deleteAvailability_whenNotFound_returns404()
            throws Exception {

        whenDeleteThrowsNotFound();

        mockMvc.perform(
                delete("/api/availability/99")
                        .principal(authentication()))
                .andExpect(status().isNotFound())
                .andExpect(
                        jsonPath("$.availability")
                                .exists());
    }

    private void whenDeleteThrowsNotFound() {
        org.mockito.Mockito
                .doThrow(
                        new AvailabilityNotFoundException(99L))
                .when(availabilityService)
                .deleteAvailability(
                        99L,
                        "kyle@test.com");
    }

    private Authentication authentication() {
        return new UsernamePasswordAuthenticationToken(
                "kyle@test.com",
                "unused",
                List.of());
    }

    private AvailabilityResponse sampleResponse() {
        return new AvailabilityResponse(
                10L,
                1L,
                1L,
                "Kyle",
                "kyle@test.com",
                LocalDate.of(2026, 10, 2),
                LocalTime.of(10, 0),
                LocalTime.of(14, 0),
                LocalDateTime.of(
                        2026, 9, 7, 10, 0));
    }
}