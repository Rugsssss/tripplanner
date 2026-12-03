package com.example.tripplanner.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
public class FollowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private FollowRepository followRepository;

    private String generateEmail() {
        return "test-" +
                UUID.randomUUID() +
                "@example.com";
        }
    

    @Test 
    void followUser_shouldPersistRelationship() throws Exception {

        // register 2 users
        String email1 = generateEmail();
        String email2 = generateEmail();

        RegisterRequest registerRequest1 =
                new RegisterRequest(
                        "Mia",
                        email1,
                        "password123"
                );

        mockMvc.perform(
                post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(registerRequest1)
                        )
        )
        .andExpect(status().isCreated());

        RegisterRequest registerRequest2 =
                new RegisterRequest(
                        "Mia",
                        email2,
                        "password123"
                );

        mockMvc.perform(
                post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(registerRequest2)
                        )
        )
        .andExpect(status().isCreated());


        // login 1 user
        LoginRequest loginRequest =
                new LoginRequest(
                        email1,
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


        // Create a follow for User A to follow User B
        // Get both users from the database
        var follower =
                userAccountRepository.findByEmailIgnoreCase(email1)
                        .orElseThrow();

        var following =
                userAccountRepository.findByEmailIgnoreCase(email2)
                        .orElseThrow();

        // Act
        mockMvc.perform(
                post("/api/follows/" + following.getId())
                        .with(csrf())
                        .session(session)
        )
        .andExpect(status().isOk());

        // Assert
        assertThat(
                followRepository.existsByFollowerIdAndFollowingId(
                        follower.getId(),
                        following.getId()
                )
        ).isTrue();

    }

    @Test 
    void unfollowUser_shouldRemoveRelationship() throws Exception {

         // register 2 users
        String email1 = generateEmail();
        String email2 = generateEmail();

        RegisterRequest registerRequest1 =
                new RegisterRequest(
                        "Mia",
                        email1,
                        "password123"
                );

        mockMvc.perform(
                post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(registerRequest1)
                        )
        )
        .andExpect(status().isCreated());

        RegisterRequest registerRequest2 =
                new RegisterRequest(
                        "Mia",
                        email2,
                        "password123"
                );

        mockMvc.perform(
                post("/api/auth/register")
                        .with(csrf())
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(registerRequest2)
                        )
        )
        .andExpect(status().isCreated());


        // login 1 user
        LoginRequest loginRequest =
                new LoginRequest(
                        email1,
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


        // Create a follow for User A to follow User B
        // Get both users from the database
        var follower =
                userAccountRepository.findByEmailIgnoreCase(email1)
                        .orElseThrow();

        var following =
                userAccountRepository.findByEmailIgnoreCase(email2)
                        .orElseThrow();

        // Act
        mockMvc.perform(
                post("/api/follows/" + following.getId())
                        .with(csrf())
                        .session(session)
        )
        .andExpect(status().isOk());

        // unfollow
        mockMvc.perform(
            delete("/api/follows/" + following.getId())
            .with(csrf())
            .session(session)
        )
        .andExpect(status().isNoContent());

        assertThat(
                followRepository.existsByFollowerIdAndFollowingId(
                        follower.getId(),
                        following.getId()
                )
        ).isFalse();

    }
}
