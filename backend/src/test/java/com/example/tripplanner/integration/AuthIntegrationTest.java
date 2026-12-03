package com.example.tripplanner.integration;

import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.UpdateProfileRequest;
import com.example.tripplanner.repository.UserAccountRepository;

import org.junit.jupiter.api.Test;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.ObjectMapper;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@SpringBootTest
@AutoConfigureMockMvc
class AuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserAccountRepository userAccountRepository;

    private String generateEmail() {
        return "test-" +
                UUID.randomUUID() +
                "@example.com";
        }

    @Test
    void register_shouldPersistUser() throws Exception {
        String email = generateEmail();

        RegisterRequest request =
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
                        objectMapper.writeValueAsString(request)
                )
        )
        .andExpect(status().isCreated());


        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();
    }

    @Test 
    void register_whenEmailAlreadyExists_returns409() throws Exception {
        String email = generateEmail();

        RegisterRequest registrationRequest1 =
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
                        objectMapper.writeValueAsString(registrationRequest1)
                )
        )
        .andExpect(status().isCreated());


        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();

        // invalid registration
        RegisterRequest registrationRequest2 =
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
                        objectMapper.writeValueAsString(registrationRequest2)
                )
        )
        .andExpect(status().isConflict());

        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();
    }

    @Test
    void login_withValidCredentials_returns200() throws Exception {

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

        mockMvc.perform(
        post("/api/auth/login")
                .with(csrf())
                .contentType("application/json")
                .content(
                        objectMapper.writeValueAsString(loginRequest)
                )
        )
        .andExpect(status().isOk());


        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();
    }

    @Test 
    void login_withInvalidCredentials_returns401() throws Exception {
         String email = generateEmail();
         String invalidEmail = "invalidEmail@email.com";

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

        LoginRequest request =
                new LoginRequest(
                        invalidEmail,
                        "password123"
                );

        mockMvc.perform(
        post("/api/auth/login")
                .with(csrf())
                .contentType("application/json")
                .content(
                        objectMapper.writeValueAsString(request)
                )
        )
        .andExpect(status().isUnauthorized()); // this is the assertion
    } 

    @Test
    void me_whenAuthenticated_returnsCurrentUser() throws Exception {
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

        var session =
                loginResult.getRequest().getSession();

        mockMvc.perform(
                get("/api/auth/me")
                        .with(csrf())
                        .session((org.springframework.mock.web.MockHttpSession) session)
        )
        .andExpect(status().isOk());

        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();
    }

    @Test
    void updateProfile_shouldPersistChanges() throws Exception {
        // ASSIGN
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

        // grab user's details
        mockMvc.perform(
                get("/api/auth/me")
                        .with(csrf())
                        .session((org.springframework.mock.web.MockHttpSession) session)
        )
        .andExpect(status().isOk());

        UpdateProfileRequest updateRequest = 
                new UpdateProfileRequest(
                        "MiaR", 
                        null, 
                        null,
                        null
                );

        // ACT
        // PUT /api/auth/me using authenticated session
        mockMvc.perform(
                put("/api/auth/me")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        updateRequest
                                )
                        )
        )
        .andExpect(status().isOk());

        // update name/email/password
        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                )
        ).isPresent();

        assertThat(
                userAccountRepository.findByEmailIgnoreCase(
                        email
                ).get().getName()
        ).isEqualTo("MiaR");
    }

    @Test
    void updateProfile_whenEmailAlreadyExists_returns409() throws Exception {
        // ASSIGN
        // delete user from repo
        String email = generateEmail();
        String email2 = generateEmail();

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

        // register another user
        RegisterRequest registerRequest2 =
                new RegisterRequest(
                        "Mia2",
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

        var session = loginResult.getRequest().getSession();

        // grab user's details
        mockMvc.perform(
                get("/api/auth/me")
                        .with(csrf())
                        .session((org.springframework.mock.web.MockHttpSession) session)
        )
        .andExpect(status().isOk());

        UpdateProfileRequest updateRequest = 
                new UpdateProfileRequest(
                        null, 
                        email2, 
                        null,
                        null
                );

        // ACT
        // PUT /api/auth/me using authenticated session
        mockMvc.perform(
                put("/api/auth/me")
                        .with(csrf())
                        .session((MockHttpSession) session)
                        .contentType("application/json")
                        .content(
                                objectMapper.writeValueAsString(
                                        updateRequest
                                )
                        )
        )
        .andExpect(status().isConflict());
    }

    @Test
    void deleteAccount_shouldRemoveUser() throws Exception {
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

        var session =
                loginResult.getRequest().getSession();

        // act
         mockMvc.perform(
                delete("/api/auth/me")
                        .with(csrf())
                        .session((org.springframework.mock.web.MockHttpSession) session)
        )
        .andExpect(status().isNoContent());

        // assert
        assertThat(
                userAccountRepository.findByEmailIgnoreCase(email)
        ).isEmpty();
    }

}