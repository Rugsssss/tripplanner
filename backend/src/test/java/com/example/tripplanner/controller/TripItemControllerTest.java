package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateTripItemRequest;
import com.example.tripplanner.dto.TripItemResponse;
import com.example.tripplanner.exception.InvalidTripItemDateException;
import com.example.tripplanner.exception.TripItemNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripItemService;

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
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;

@WebMvcTest(TripItemController.class)
@AutoConfigureMockMvc(addFilters = false)
class TripItemControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @MockitoBean
        private TripItemService tripItemService;

        @MockitoBean
        private TripAccessService tripAccessService;

        @Test
        void getTripItems_returns200AndItems() throws Exception {
                Long tripId = 1L;

                TripItemResponse response = new TripItemResponse(
                                10L,
                                tripId,
                                "Dinner at Sushi Dai",
                                "Food",
                                "Toyosu Market",
                                LocalDate.of(2026, 12, 15),
                                LocalTime.of(19, 30),
                                "Reservation for 5 people",
                                new BigDecimal("120.00"),
                                LocalDateTime.of(2026, 9, 2, 22, 30));

                when(tripItemService.getTripItems(tripId))
                                .thenReturn(List.of(response));

                mockMvc.perform(get("/api/trips/{tripId}/items", tripId)
                                .principal(authentication()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$").isArray())
                                .andExpect(jsonPath("$[0].id").value(10))
                                .andExpect(jsonPath("$[0].tripId").value(1))
                                .andExpect(jsonPath("$[0].title").value("Dinner at Sushi Dai"))
                                .andExpect(jsonPath("$[0].itemType").value("Food"))
                                .andExpect(jsonPath("$[0].location").value("Toyosu Market"));
        }

        @Test
        void getTripItems_whenTripDoesNotExist_returns404() throws Exception {
                Long tripId = 999L;

                when(tripItemService.getTripItems(tripId))
                                .thenThrow(new TripNotFoundException(tripId));

                mockMvc.perform(get("/api/trips/{tripId}/items", tripId)
                                .principal(authentication()))
                                .andExpect(status().isNotFound())
                                .andExpect(jsonPath("$.trip")
                                                .value("Trip not found: 999"));
        }

        @Test
        void createTripItem_withValidRequest_returns201() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner at Sushi Dai",
                                "Food",
                                "Toyosu Market",
                                LocalDate.of(2026, 12, 15),
                                LocalTime.of(19, 30),
                                "Reservation for 5 people",
                                new BigDecimal("120.00"));

                TripItemResponse response = new TripItemResponse(
                                10L,
                                tripId,
                                request.title(),
                                request.itemType(),
                                request.location(),
                                request.itemDate(),
                                request.itemTime(),
                                request.notes(),
                                request.estimatedCost(),
                                LocalDateTime.of(2026, 9, 2, 22, 30));

                when(tripItemService.createTripItem(eq(tripId), any()))
                                .thenReturn(response);

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isCreated())
                                .andExpect(header().string(
                                                "Location",
                                                "/api/trips/1/items/10"))
                                .andExpect(jsonPath("$.id").value(10))
                                .andExpect(jsonPath("$.tripId").value(1))
                                .andExpect(jsonPath("$.title")
                                                .value("Dinner at Sushi Dai"))
                                .andExpect(jsonPath("$.itemType").value("Food"));
        }

        @Test
        void createTripItem_withBlankTitle_returns400() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 12, 15),
                                null,
                                null,
                                null);

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.title").exists());
        }

        @Test
        void createTripItem_withMissingDate_returns400() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                null,
                                null,
                                null,
                                null);

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.itemDate").exists());
        }

        @Test
        void createTripItem_withNegativeCost_returns400() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 12, 15),
                                null,
                                null,
                                new BigDecimal("-10.00"));

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.estimatedCost").exists());
        }

        @Test
        void createTripItem_withNonWebBookingUrl_returns400() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 12, 15),
                                null,
                                null,
                                null,
                                null,
                                "javascript:alert(1)");

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.bookingUrl").exists());
        }

        @Test
        void createTripItem_withUpperCaseBookingUrlScheme_returns201() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 12, 15),
                                null,
                                null,
                                null,
                                null,
                                "HTTPS://www.klook.com/activity/123");

                when(tripItemService.createTripItem(eq(tripId), any(CreateTripItemRequest.class)))
                                .thenReturn(new TripItemResponse(
                                                10L,
                                                tripId,
                                                "Dinner",
                                                "Food",
                                                "Tokyo",
                                                LocalDate.of(2026, 12, 15),
                                                null,
                                                null,
                                                null,
                                                LocalDateTime.of(2026, 9, 2, 22, 30)));

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isCreated());
        }

        @Test
        void createTripItem_whenTripDoesNotExist_returns404() throws Exception {
                Long tripId = 999L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 12, 15),
                                null,
                                null,
                                null);

                when(tripItemService.createTripItem(eq(tripId), any()))
                                .thenThrow(new TripNotFoundException(tripId));

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isNotFound())
                                .andExpect(jsonPath("$.trip")
                                                .value("Trip not found: 999"));
        }

        @Test
        void createTripItem_whenDateOutsideTrip_returns400() throws Exception {
                Long tripId = 1L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner",
                                "Food",
                                "Tokyo",
                                LocalDate.of(2026, 11, 30),
                                null,
                                null,
                                null);

                when(tripItemService.createTripItem(eq(tripId), any()))
                                .thenThrow(new InvalidTripItemDateException(
                                                "itemDate cannot be before the trip start date"));

                mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                                .principal(authentication())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.itemDate")
                                                .value("itemDate cannot be before the trip start date"));
        }

        @Test
        void getTripItem_whenItemExists_returns200() throws Exception {
                Long tripId = 1L;
                Long itemId = 10L;

                TripItemResponse response = new TripItemResponse(
                                itemId,
                                tripId,
                                "Dinner in Tokyo",
                                "Food",
                                "Shibuya",
                                LocalDate.of(2026, 12, 15),
                                LocalTime.of(19, 30),
                                "Dinner reservation",
                                new BigDecimal("80.00"),
                                LocalDateTime.of(2026, 9, 2, 22, 30));

                when(tripItemService.getTripItem(tripId, itemId))
                                .thenReturn(response);

                mockMvc.perform(
                                get("/api/trips/{tripId}/items/{itemId}", tripId, itemId)
                                                .principal(authentication()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.id").value(10))
                                .andExpect(jsonPath("$.tripId").value(1))
                                .andExpect(jsonPath("$.title").value("Dinner in Tokyo"))
                                .andExpect(jsonPath("$.itemType").value("Food"));
        }

        @Test
        void getTripItem_whenItemDoesNotExist_returns404() throws Exception {
                Long tripId = 1L;
                Long itemId = 999L;

                when(tripItemService.getTripItem(tripId, itemId))
                                .thenThrow(new TripItemNotFoundException(tripId, itemId));

                mockMvc.perform(
                                get("/api/trips/{tripId}/items/{itemId}", tripId, itemId)
                                                .principal(authentication()))
                                .andExpect(status().isNotFound())
                                .andExpect(jsonPath("$.tripItem")
                                                .value("Trip item not found: 999 for trip: 1"));
        }

        // test for put logcic making API CRUD
        @Test
        void updateTripItem_withValidRequest_returns200() throws Exception {
                Long tripId = 1L;
                Long itemId = 10L;

                CreateTripItemRequest request = new CreateTripItemRequest(
                                "Dinner in Shinjuku",
                                "Food",
                                "Shinjuku",
                                LocalDate.of(2026, 12, 15),
                                LocalTime.of(20, 0),
                                "Updated reservation",
                                new BigDecimal("95.00"));

                TripItemResponse response = new TripItemResponse(
                                itemId,
                                tripId,
                                request.title(),
                                request.itemType(),
                                request.location(),
                                request.itemDate(),
                                request.itemTime(),
                                request.notes(),
                                request.estimatedCost(),
                                LocalDateTime.of(2026, 9, 5, 23, 30));

                when(tripItemService.updateTripItem(
                                eq(tripId),
                                eq(itemId),
                                any())).thenReturn(response);

                mockMvc.perform(
                                put("/api/trips/{tripId}/items/{itemId}", tripId, itemId)
                                                .principal(authentication())
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.id").value(10))
                                .andExpect(jsonPath("$.tripId").value(1))
                                .andExpect(jsonPath("$.title")
                                                .value("Dinner in Shinjuku"))
                                .andExpect(jsonPath("$.location")
                                                .value("Shinjuku"))
                                .andExpect(jsonPath("$.estimatedCost")
                                                .value(95.00));
        }

        @Test
        void deleteTripItem_whenItemExists_returns204() throws Exception {
                Long tripId = 1L;
                Long itemId = 10L;

                mockMvc.perform(
                                delete("/api/trips/{tripId}/items/{itemId}", tripId, itemId)
                                                .principal(authentication()))
                                .andExpect(status().isNoContent());
        }

        @Test
        void deleteTripItem_whenItemDoesNotExist_returns404() throws Exception {
                Long tripId = 1L;
                Long itemId = 999L;

                doThrow(new TripItemNotFoundException(tripId, itemId))
                                .when(tripItemService)
                                .deleteTripItem(tripId, itemId);

                mockMvc.perform(
                                delete("/api/trips/{tripId}/items/{itemId}", tripId, itemId)
                                                .principal(authentication()))
                                .andExpect(status().isNotFound())
                                .andExpect(jsonPath("$.tripItem")
                                                .value("Trip item not found: 999 for trip: 1"));
        }

        private Authentication authentication() {
                return new UsernamePasswordAuthenticationToken(
                                "kyle@example.com",
                                "unused",
                                List.of());
        }

}
