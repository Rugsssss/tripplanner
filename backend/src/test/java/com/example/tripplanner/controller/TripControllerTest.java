package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.dto.UpdateTripRequest;
import com.example.tripplanner.exception.InvalidTripDatesException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.service.TripMemberService;
import com.example.tripplanner.service.TripService;
import com.example.tripplanner.support.TripTestFactory;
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
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TripController.class)
@AutoConfigureMockMvc(addFilters = false)
class TripControllerTest {

    private static final String USER_EMAIL = "kyle@example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private TripService tripService;

    @MockitoBean
    private TripMemberService tripMemberService;

    @Test
    void getMyTrips_returns200AndTripList() throws Exception {
        TripResponse response = TripTestFactory.sampleTripResponse();

        when(tripService.getTripsForUser(USER_EMAIL))
                .thenReturn(List.of(response));

        mockMvc.perform(get("/api/trips")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].id").value(response.id()))
                .andExpect(jsonPath("$[0].name").value(response.name()))
                .andExpect(jsonPath("$[0].destination").value(response.destination()));
    }

    @Test
    void getMyTrips_returns200AndEmptyList() throws Exception {
        when(tripService.getTripsForUser(USER_EMAIL))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/trips")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void getTripById_whenFound_returns200AndTrip() throws Exception {
        TripResponse response = TripTestFactory.sampleTripResponse();

        when(tripService.getTripForViewer(response.id(), USER_EMAIL))
                .thenReturn(response);

        mockMvc.perform(get("/api/trips/{id}", response.id())
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(response.id()))
                .andExpect(jsonPath("$.name").value(response.name()))
                .andExpect(jsonPath("$.destination").value(response.destination()));
    }

    @Test
    void getTripById_whenNotFound_returns404() throws Exception {
        Long id = 1L;

        when(tripService.getTripForViewer(id, USER_EMAIL))
                .thenThrow(new TripNotFoundException(id));

        mockMvc.perform(get("/api/trips/{id}", id)
                        .principal(authentication()))
                .andExpect(status().isNotFound());
    }

    @Test
    void createTrip_withValidRequest_returns201AndAddsOwner() throws Exception {
        TripResponse response = TripTestFactory.sampleTripResponse();

        when(tripService.createTrip(any()))
                .thenReturn(response);

        CreateTripRequest request = TripTestFactory.sampleCreateRequest();

        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().string(
                        "Location",
                        "/api/trips/" + response.id()))
                .andExpect(jsonPath("$.id").value(response.id()))
                .andExpect(jsonPath("$.name").value(response.name()))
                .andExpect(jsonPath("$.destination").value(response.destination()));

        verify(tripMemberService)
                .addTripOwner(response.id(), USER_EMAIL);
    }

    @Test
    void createTrip_withBlankName_returns400() throws Exception {
        CreateTripRequest request = new CreateTripRequest(
                "",
                "Tokyo",
                LocalDate.of(2026, 9, 10),
                LocalDate.of(2026, 9, 18),
                null,
                null);

        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.name").exists());
    }

    @Test
    void createTrip_withBlankDestination_returns400() throws Exception {
        CreateTripRequest request = new CreateTripRequest(
                "Japan 2026",
                "",
                LocalDate.of(2026, 9, 10),
                LocalDate.of(2026, 9, 18),
                null,
                null);

        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.destination").exists());
    }

    @Test
    void createTrip_withMissingDates_returns400() throws Exception {
        CreateTripRequest request = new CreateTripRequest(
                "Japan 2026",
                "Tokyo",
                null,
                null,
                null,
                null);

        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.startDate").exists())
                .andExpect(jsonPath("$.endDate").exists());
    }

    @Test
    void createTrip_withEndDateBeforeStartDate_returns400() throws Exception {
        when(tripService.createTrip(any()))
                .thenThrow(new InvalidTripDatesException(
                        "endDate must not be before startDate"));

        CreateTripRequest request = new CreateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2026, 9, 18),
                LocalDate.of(2026, 9, 10),
                null,
                null);

        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.endDate").exists());
    }

    @Test
    void createTrip_withMalformedJson_returns400() throws Exception {
        mockMvc.perform(post("/api/trips")
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ not valid json"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateTrip_withValidRequest_returns200() throws Exception {
        UpdateTripRequest request = TripTestFactory.sampleUpdateRequest();
        TripResponse response = TripResponse.from(
                TripTestFactory.sampleTrip(),
                TripMemberRole.OWNER);

        when(tripService.updateTrip(eq(1L), eq(USER_EMAIL), any(UpdateTripRequest.class)))
                .thenReturn(response);

        mockMvc.perform(put("/api/trips/{id}", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(response.id()))
                .andExpect(jsonPath("$.name").value(response.name()));

        verify(tripService).updateTrip(eq(1L), eq(USER_EMAIL), any(UpdateTripRequest.class));
    }

    @Test
    void updateTrip_whenNotOwner_returns403() throws Exception {
        when(tripService.updateTrip(eq(1L), eq(USER_EMAIL), any(UpdateTripRequest.class)))
                .thenThrow(new TripMemberAccessDeniedException("Only the trip owner can do this"));

        mockMvc.perform(put("/api/trips/{id}", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                TripTestFactory.sampleUpdateRequest())))
                .andExpect(status().isForbidden());
    }

    @Test
    void updateTrip_whenTripHasEnded_returns409() throws Exception {
        when(tripService.updateTrip(eq(1L), eq(USER_EMAIL), any(UpdateTripRequest.class)))
                .thenThrow(new TripEndedException());

        mockMvc.perform(put("/api/trips/{id}", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                TripTestFactory.sampleUpdateRequest())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.trip").value("This trip has ended and is now read-only"));
    }

    @Test
    void updateTrip_withBlankName_returns400() throws Exception {
        UpdateTripRequest request = new UpdateTripRequest(
                "",
                "Kyoto",
                LocalDate.of(2026, 10, 1),
                LocalDate.of(2026, 10, 10),
                TripVisibility.PRIVATE);

        mockMvc.perform(put("/api/trips/{id}", 1L)
                        .principal(authentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.name").exists());
    }

    private Authentication authentication() {
        return new UsernamePasswordAuthenticationToken(
                USER_EMAIL,
                "unused",
                List.of());
    }
}
