package com.example.tripplanner.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.TripAnnouncement;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripRepository;
import tools.jackson.databind.ObjectMapper;

import org.springframework.mock.web.MockHttpSession;
import java.time.LocalDate;
import java.util.UUID;


@SpringBootTest
@AutoConfigureMockMvc
public class TripIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private TripAnnouncementRepository tripAnnouncementRepository;

    private String generateEmail() {
        return "test-" +
                UUID.randomUUID() +
                "@example.com";
        }


    @Test 
    void createTrip_shouldPersistTrip() throws Exception {
        String email = generateEmail();

        // register same user
        RegisterRequest registerRequest =
                new RegisterRequest(
                        "Mia",
                        email,
                        "password123"
                );

        mockMvc.perform(
        post("/api/auth/register")
                .with(csrf())
                .contentType("application/json")
                .content(
                        objectMapper.writeValueAsString(registerRequest)
                )
        )
        .andExpect(status().isCreated());

        // login user
        LoginRequest loginRequest =
                new LoginRequest(
                        email,
                        "password123"
                );

         var loginResult =
                mockMvc.perform(
                        post("/api/auth/login")
                                .with(csrf())
                                .contentType("application/json")
                                .content(
                                        objectMapper.writeValueAsString(
                                                loginRequest
                                        )
                                )
                )
                .andExpect(status().isOk())
                .andReturn();

        var session =
                loginResult.getRequest().getSession();
        
        // create a trip
        CreateTripRequest createTripRequest = new CreateTripRequest(
            "Japan 2026", 
            "Nagasaki, Japan", 
            LocalDate.of(2026, 10, 21),
            LocalDate.of(2026, 10, 31),
            "Besties Trip", 
            null
        );


        // act
        mockMvc.perform(
                post("/api/trips")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        createTripRequest
                                )
                        )
        )
        .andExpect(status().isCreated());

        // assert
        assertThat(tripRepository.findAll())
            .isNotEmpty();

        assertThat(
                tripRepository.findAll()
                        .stream()
                        .anyMatch(t ->
                                t.getName().equals("Japan 2026"))
        ).isTrue();
    }

    @Test 
    void getPublicTrips_shouldReturnTrips() throws Exception {
        String email = generateEmail();

        RegisterRequest registerRequest =
                new RegisterRequest(
                        "Mia",
                        email,
                        "password123"
                );

        mockMvc.perform(
        post("/api/auth/register")
                .with(csrf())
                .contentType("application/json")
                .content(
                        objectMapper.writeValueAsString(registerRequest)
                )
        )
        .andExpect(status().isCreated());

        // login user
        LoginRequest loginRequest =
                new LoginRequest(
                        email,
                        "password123"
                );

         var loginResult =
                mockMvc.perform(
                        post("/api/auth/login")
                                .with(csrf())
                                .contentType("application/json")
                                .content(
                                        objectMapper.writeValueAsString(
                                                loginRequest
                                        )
                                )
                )
                .andExpect(status().isOk())
                .andReturn();

        var session =
                loginResult.getRequest().getSession();
        
        // create a trip
        CreateTripRequest createTripRequest = new CreateTripRequest(
            "Japan 2026", 
            "Nagasaki, Japan", 
            LocalDate.of(2026, 10, 21),
            LocalDate.of(2026, 10, 31),
            "Besties Trip", 
            null,
            TripVisibility.PUBLIC
        );

        CreateTripRequest createTripRequest2 = new CreateTripRequest(
            "Germany 2026", 
            "Hamburg, Germany", 
            LocalDate.of(2026, 11, 21),
            LocalDate.of(2026, 11, 25),
            "Besties Trip 2", 
            null,
            TripVisibility.PUBLIC
        );

        mockMvc.perform(
                post("/api/trips")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        createTripRequest
                                )
                        )
        )
        .andExpect(status().isCreated());

        mockMvc.perform(
                post("/api/trips")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        createTripRequest2
                                )
                        )
        )
        .andExpect(status().isCreated());

        // assert
        assertThat(
                tripRepository.findAll()
                        .stream()
                        .map(t -> t.getName())
        )
        .contains(
                "Japan 2026",
                "Germany 2026"
        );

    }

    @Test
    void getTripById_shouldReturnTrip() throws Exception {

        String email = generateEmail();

        RegisterRequest registerRequest =
                new RegisterRequest(
                        "Mia",
                        email,
                        "password123"
                );

        mockMvc.perform(
                post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(registerRequest)
                        )
        )
        .andExpect(status().isCreated());

        LoginRequest loginRequest =
                new LoginRequest(
                        email,
                        "password123"
                );

        var loginResult =
                mockMvc.perform(
                        post("/api/auth/login")
                                .with(csrf())
                                .contentType("application/json")
                                .content(
                                        objectMapper.writeValueAsString(
                                                loginRequest
                                        )
                                )
                )
                .andExpect(status().isOk())
                .andReturn();

        MockHttpSession session =
                (MockHttpSession) loginResult
                        .getRequest()
                        .getSession();

        String tripName =
                "Japan-" + System.currentTimeMillis();

        CreateTripRequest createTripRequest =
                new CreateTripRequest(
                        tripName,
                        "Nagasaki, Japan",
                        LocalDate.of(2026, 10, 21),
                        LocalDate.of(2026, 10, 31),
                        "Besties Trip",
                        null,
                        TripVisibility.PUBLIC
                );

        mockMvc.perform(
                post("/api/trips")
                        .with(csrf())
                        .session(session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        createTripRequest
                                )
                        )
        )
        .andExpect(status().isCreated());

        Long tripId =
                tripRepository.findAll()
                        .stream()
                        .filter(t ->
                                tripName.equals(
                                        t.getName()
                                )
                        )
                        .findFirst()
                        .orElseThrow()
                        .getId();

        mockMvc.perform(
                get("/api/trips/" + tripId)
                        .session(session)
        )
        .andExpect(status().isOk());

        assertThat(
                tripRepository.findById(tripId)
        ).isPresent();

        assertThat(
                tripRepository.findById(tripId)
                        .orElseThrow()
                        .getName()
        ).isEqualTo(tripName);
    }

    @Test 
    void deleteTrip_shouldRemoveTrip() throws Exception {

        String email = generateEmail();

        RegisterRequest registerRequest =
                new RegisterRequest(
                        "Mia",
                        email,
                        "password123"
                );

        mockMvc.perform(
        post("/api/auth/register")
                .with(csrf())
                .contentType("application/json")
                .content(
                        objectMapper.writeValueAsString(registerRequest)
                )
        )
        .andExpect(status().isCreated());

        // login user
        LoginRequest loginRequest =
                new LoginRequest(
                        email,
                        "password123"
                );

         var loginResult =
                mockMvc.perform(
                        post("/api/auth/login")
                                .with(csrf())
                                .contentType("application/json")
                                .content(
                                        objectMapper.writeValueAsString(
                                                loginRequest
                                        )
                                )
                )
                .andExpect(status().isOk())
                .andReturn();

        var session =
                loginResult.getRequest().getSession();

        String tripName =
                "Japan-" + System.currentTimeMillis();
        
        // create a trip
        CreateTripRequest createTripRequest = new CreateTripRequest(
            tripName, 
            "Nagasaki, Japan", 
            LocalDate.of(2026, 10, 21),
            LocalDate.of(2026, 10, 31),
            "Besties Trip", 
            null,
            TripVisibility.PUBLIC
        );

        mockMvc.perform(
                post("/api/trips")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        createTripRequest
                                )
                        )
        )
        .andExpect(status().isCreated());

        Long tripId =
                tripRepository.findAll()
                        .stream()
                        .filter(t ->
                                tripName.equals(
                                        t.getName()
                                )
                        )
                        .findFirst()
                        .orElseThrow()
                        .getId();

        var announcementResult = mockMvc.perform(
                post("/api/trips/" + tripId + "/announcements")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(
                                new TripAnnouncement("Meeting point", "Meet at the lobby.")))
        )
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.createdById").isNotEmpty())
        .andReturn();

        Long announcementId = objectMapper.readTree(
                announcementResult.getResponse().getContentAsString())
                .get("id")
                .asLong();

        mockMvc.perform(
                put("/api/trips/" + tripId + "/announcements/" + announcementId)
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(
                                new TripAnnouncement("Updated meeting point", "Meet at the lobby.")))
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.createdById").isNotEmpty());

        mockMvc.perform(
                delete("/api/trips/" + tripId + "/announcements/" + announcementId)
                        .with(csrf())
                        .session((MockHttpSession) session)
        )
        .andExpect(status().isNoContent());

        mockMvc.perform(
                delete("/api/trips/" + tripId)
                        .with(csrf())
                        .session((MockHttpSession) session)
        )
        .andExpect(status().isNoContent());

        // assert
        assertThat(
            tripRepository.findById(tripId)
        ).isEmpty();
        assertThat(tripAnnouncementRepository
                .findByTripIdOrderByCreatedAtDesc(tripId)).isEmpty();
    }
}
