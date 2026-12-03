package com.example.tripplanner.controller;

import com.example.tripplanner.dto.BookingLinkResponse;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.service.BookingLinkService;
import com.example.tripplanner.service.TripAccessService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BookingLinkController.class)
@AutoConfigureMockMvc(addFilters = false)
class BookingLinkControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BookingLinkService bookingLinkService;

    @MockitoBean
    private TripAccessService tripAccessService;

    @Test
    void getBookingLinks_returns200AndLinks() throws Exception {
        Trip trip = new Trip();
        trip.setId(1L);

        when(tripAccessService.requireCanView(1L, "kyle@example.com"))
                .thenReturn(trip);
        when(bookingLinkService.getBookingLinks(trip))
                .thenReturn(List.of(new BookingLinkResponse(
                        "Klook",
                        "Activities",
                        "https://www.klook.com/search/result/?query=Tokyo")));

        mockMvc.perform(get("/api/trips/{tripId}/booking-links", 1L)
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].provider").value("Klook"))
                .andExpect(jsonPath("$[0].category").value("Activities"))
                .andExpect(jsonPath("$[0].url")
                        .value("https://www.klook.com/search/result/?query=Tokyo"));
    }

    @Test
    void getBookingLinks_whenTripDoesNotExist_returns404() throws Exception {
        when(tripAccessService.requireCanView(999L, "kyle@example.com"))
                .thenThrow(new TripNotFoundException(999L));

        mockMvc.perform(get("/api/trips/{tripId}/booking-links", 999L)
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
