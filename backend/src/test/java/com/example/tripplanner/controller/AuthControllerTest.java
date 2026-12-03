package com.example.tripplanner.controller;

import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.UserAccountResponse;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.EmailAlreadyInUseException;
import com.example.tripplanner.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.security.core.Authentication;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;

import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.UpdateProfileRequest;
import org.springframework.security.authentication.BadCredentialsException;

@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @MockitoBean
        private AuthService authService;

        @Test
        void register_withValidRequest_returns201() throws Exception {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "kyle@example.com",
                                "password123");

                UserAccountResponse response = new UserAccountResponse(
                                1L,
                                "Kyle",
                                "kyle@example.com",
                                "plane",
                                LocalDateTime.of(2026, 9, 6, 0, 30));

                when(authService.register(any(RegisterRequest.class)))
                                .thenReturn(response);

                mockMvc.perform(post("/api/auth/register")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isCreated())
                                .andExpect(header().string(
                                                "Location",
                                                "/api/users/1"))
                                .andExpect(jsonPath("$.id").value(1))
                                .andExpect(jsonPath("$.name").value("Kyle"))
                                .andExpect(jsonPath("$.email").value("kyle@example.com"))
                                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        }

        @Test
        void register_withInvalidEmail_returns400() throws Exception {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "not-an-email",
                                "password123");

                mockMvc.perform(post("/api/auth/register")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest());
        }

        @Test
        void register_withShortPassword_returns400() throws Exception {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "kyle@example.com",
                                "123");

                mockMvc.perform(post("/api/auth/register")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest());
        }

        @Test
        void register_whenEmailAlreadyExists_returns409() throws Exception {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "kyle@example.com",
                                "password123");

                when(authService.register(any(RegisterRequest.class)))
                                .thenThrow(new EmailAlreadyInUseException(
                                                "kyle@example.com"));

                mockMvc.perform(post("/api/auth/register")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isConflict())
                                .andExpect(jsonPath("$.email")
                                                .value("Email already in use: kyle@example.com"));
        }

        @Test
        void login_withValidCredentials_returns200AndUser() throws Exception {

                LoginRequest request = new LoginRequest(
                                "kyle@example.com",
                                "password123");

                Authentication authentication = org.mockito.Mockito.mock(Authentication.class);

                UserAccountResponse response = new UserAccountResponse(
                                1L,
                                "Kyle",
                                "kyle@example.com",
                                "plane",
                                LocalDateTime.of(2026, 9, 6, 1, 0));

                when(authService.authenticate(any(LoginRequest.class)))
                                .thenReturn(authentication);

                when(authentication.getName())
                                .thenReturn("kyle@example.com");

                when(authService.getUserByEmail("kyle@example.com"))
                                .thenReturn(response);

                mockMvc.perform(post("/api/auth/login")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.id").value(1))
                                .andExpect(jsonPath("$.name").value("Kyle"))
                                .andExpect(jsonPath("$.email").value("kyle@example.com"))
                                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        }

        @Test
        void login_withInvalidCredentials_returns401() throws Exception {

                LoginRequest request = new LoginRequest(
                                "kyle@example.com",
                                "wrongpassword");

                when(authService.authenticate(any(LoginRequest.class)))
                                .thenThrow(new BadCredentialsException("Bad credentials"));

                mockMvc.perform(post("/api/auth/login")
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isUnauthorized())
                                .andExpect(jsonPath("$.auth")
                                                .value("Invalid email or password"));
        }

        @Test
        void updateProfile_withValidRequest_returns200() throws Exception {
                UpdateProfileRequest request = new UpdateProfileRequest(
                                "MiaR",
                                null,
                                null,
                                null
                        );

                UserAccountResponse response =
                        new UserAccountResponse(
                                1L,
                                "MiaR",
                                "mia@example.com",
                                "plane",
                                LocalDateTime.now()
                        );

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("mia@example.com");

                when(authentication.getAuthorities())
                        .thenReturn(List.of());

                when(authService.updateProfile(
                        anyString(),
                        any(UpdateProfileRequest.class)
                )).thenReturn(response);

                
                mockMvc.perform(
                        put("/api/auth/me")
                                .principal(authentication)
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request))
                )
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.id")
                                .value(1))
                        .andExpect(jsonPath("$.name")
                                .value("MiaR"))
                        .andExpect(jsonPath("$.email")
                                .value("mia@example.com"));
        }
        
        @Test
        void updateProfile_whenEmailAlreadyExists_returns409() throws Exception {

                UpdateProfileRequest request = new UpdateProfileRequest(
                        null,
                        "mia@email.com",
                        null,
                        null
                );

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("miaRoss@email.com");

                when(authentication.getAuthorities())
                        .thenReturn(List.of());

                when(authService.updateProfile(
                        anyString(),
                        any(UpdateProfileRequest.class)
                )).thenThrow(
                        new EmailAlreadyInUseException(
                                "mia@email.com"
                        )
                );

                mockMvc.perform(
                        put("/api/auth/me")
                                .principal(authentication)
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request))
                )
                        .andExpect(status().isConflict());
        }
        
        @Test
        void updateProfile_whenUserNotFound_returns401() throws Exception {

                UpdateProfileRequest request = new UpdateProfileRequest(
                        "MiaR",
                        null,
                        null, null
                );

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("mia@example.com");

                when(authentication.getAuthorities())
                        .thenReturn(List.of());

                when(authService.updateProfile(
                        anyString(),
                        any(UpdateProfileRequest.class)
                )).thenThrow(
                        new AuthenticatedUserNotFoundException(
                                "mia@example.com"
                        )
                );

                mockMvc.perform(
                        put("/api/auth/me")
                                .principal(authentication)
                                .contentType("application/json")
                                .content(objectMapper.writeValueAsString(request))
                )
                        .andExpect(status().isUnauthorized())
                        .andExpect(jsonPath("$.auth")
                                .value("Authenticated user no longer exists"));
        }

        @Test
        void deleteAccount_withExistingUser_returns204() throws Exception {

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("mia@example.com");

                mockMvc.perform(
                        delete("/api/auth/me")    
                                .principal(authentication)     
                )
                        .andExpect(status().isNoContent());
        }

        @Test
        void deleteAccount_invalidatesSession() throws Exception {

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("mia@example.com");

                MockHttpSession session = new MockHttpSession();

                mockMvc.perform(
                        delete("/api/auth/me")
                                .principal(authentication)
                                .session(session)
                )
                        .andExpect(status().isNoContent());

                assertThat(session.isInvalid()).isTrue();
        }

        @Test
        void deleteAccount_whenUserNotFound_returns401() throws Exception {

                Authentication authentication =
                        mock(Authentication.class);

                when(authentication.getName())
                        .thenReturn("mia@example.com");

                doThrow(
                        new AuthenticatedUserNotFoundException(
                                "mia@example.com"
                        )
                ).when(authService)
                .deleteAccount(anyString());

                mockMvc.perform(
                        delete("/api/auth/me")
                                .principal(authentication)
                )
                        .andExpect(status().isUnauthorized())
                        .andExpect(jsonPath("$.auth")
                                .value("Authenticated user no longer exists"));
        }
}