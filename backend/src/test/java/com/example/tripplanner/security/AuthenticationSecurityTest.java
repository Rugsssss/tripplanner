package com.example.tripplanner.security;

import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.model.UserRole;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthenticationSecurityTest extends SecurityTestSupport {

    @ParameterizedTest(name = "GET {0} without logging in returns 401")
    @ValueSource(strings = {
            "/api/auth/me",
            "/api/trips",
            "/api/trips/public",
            "/api/trips/1",
            "/api/trips/1/items",
            "/api/trips/1/members",
            "/api/invitations/me",
            "/api/availability/trips/1",
            "/api/expenses/trips/1",
            "/api/currencies/convert",
            "/api/users",
            "/api/follows/following"
    })
    void protectedEndpoints_withoutLogin_return401(String path) throws Exception {
        mockMvc.perform(get(path))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void publicEndpoints_withoutLogin_areReachable() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    @Test
    void login_withValidCredentials_startsSessionThatCanAccessProfile() throws Exception {
        UserAccount alice = createUser("Alice");

        MockHttpSession session = login(alice.getEmail(), PASSWORD);

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(alice.getEmail()));
    }

    @Test
    void login_withWrongPassword_returns401() throws Exception {
        UserAccount alice = createUser("Alice");

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest(alice.getEmail(), "wrong-password"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.id").doesNotExist());
    }

    @Test
    void login_withUnknownEmail_givesSameResponseAsWrongPassword() throws Exception {
        UserAccount alice = createUser("Alice");

        String wrongPassword = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest(alice.getEmail(), "wrong-password"))))
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();

        String unknownEmail = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest("nobody@example.com", "wrong-password"))))
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();

        // Identical responses mean an attacker cannot tell which emails are registered.
        assertEquals(wrongPassword, unknownEmail);
    }

    @Test
    void logout_invalidatesSession() throws Exception {
        UserAccount alice = createUser("Alice");
        MockHttpSession session = login(alice.getEmail(), PASSWORD);

        mockMvc.perform(post("/api/auth/logout")
                        .session(session)
                        .with(csrf()))
                .andExpect(status().isNoContent());

        assertTrue(session.isInvalid());
    }

    @Test
    void login_issuesNewSessionId() throws Exception {
        UserAccount alice = createUser("Alice");

        // The frontend fetches a CSRF token before logging in, which creates a session.
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession preLoginSession = (MockHttpSession) csrfResult.getRequest().getSession(false);
        String preLoginId = preLoginSession.getId();
        JsonNode csrfToken = objectMapper.readTree(csrfResult.getResponse().getContentAsString());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .session(preLoginSession)
                        .header(csrfToken.get("headerName").asString(), csrfToken.get("token").asString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest(alice.getEmail(), PASSWORD))))
                .andExpect(status().isOk())
                .andReturn();

        assertNotEquals(preLoginId, loginResult.getRequest().getSession(false).getId());
    }

    @Test
    void register_storesPasswordAsBcryptHash_andNeverReturnsIt() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new RegisterRequest("Bob", "bob@example.com", PASSWORD))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        String storedHash = userAccountRepository.findByEmailIgnoreCase("bob@example.com")
                .orElseThrow()
                .getPasswordHash();

        assertNotEquals(PASSWORD, storedHash);
        assertTrue(storedHash.startsWith("$2"), "expected a BCrypt hash");
        assertTrue(passwordEncoder.matches(PASSWORD, storedHash));
    }

    @Test
    void register_withShortPassword_returns400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new RegisterRequest("Bob", "bob@example.com", "short"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_cannotGrantItselfAdminRole() throws Exception {
        String body = """
                {"name": "Mallory", "email": "mallory@example.com",
                 "password": "Password123!", "role": "ADMIN"}
                """;

        mockMvc.perform(post("/api/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"));

        UserAccount saved = userAccountRepository.findByEmailIgnoreCase("mallory@example.com").orElseThrow();
        assertEquals(UserRole.USER, saved.getRole());
    }

    private MockHttpSession login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();

        return (MockHttpSession) result.getRequest().getSession(false);
    }
}
