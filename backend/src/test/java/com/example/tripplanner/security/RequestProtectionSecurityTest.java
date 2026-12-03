package com.example.tripplanner.security;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.time.LocalDate;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Checks the protections around requests: CSRF tokens, CORS, security
 * headers and input handling.
 */
class RequestProtectionSecurityTest extends SecurityTestSupport {

    private static final String FRONTEND_ORIGIN = "http://localhost:5173";

    @Test
    void publicProfile_withoutLogin_returnsSafeProfileDetails() throws Exception {
        UserAccount alice = createUser("Alice");

        mockMvc.perform(get("/api/users/{id}/profile", alice.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(alice.getId()))
                .andExpect(jsonPath("$.name").value(alice.getName()))
                .andExpect(jsonPath("$.email").doesNotExist());
    }

    // --- CSRF ---

    @Test
    void login_withoutCsrfToken_returns403() throws Exception {
        UserAccount alice = createUser("Alice");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new LoginRequest(alice.getEmail(), PASSWORD))))
                .andExpect(status().isForbidden());
    }

    @Test
    void deleteAccount_withoutCsrfToken_returns403AndKeepsAccount() throws Exception {
        UserAccount alice = createUser("Alice");

        mockMvc.perform(delete("/api/auth/me").with(as(alice)))
                .andExpect(status().isForbidden());

        assertTrue(userAccountRepository.existsById(alice.getId()));
    }

    @Test
    void follow_withoutCsrfToken_returns403() throws Exception {
        UserAccount alice = createUser("Alice");
        UserAccount bob = createUser("Bob");

        mockMvc.perform(post("/api/follows/{userId}", bob.getId()).with(as(alice)))
                .andExpect(status().isForbidden());
    }

    @Test
    void follow_withCsrfToken_succeeds() throws Exception {
        UserAccount alice = createUser("Alice");
        UserAccount bob = createUser("Bob");

        mockMvc.perform(post("/api/follows/{userId}", bob.getId())
                        .with(as(alice))
                        .with(csrf()))
                .andExpect(status().isOk());
    }

    @Test
    void createTrip_withoutCsrfToken_returns403() throws Exception {
        UserAccount alice = createUser("Alice");
        CreateTripRequest request = new CreateTripRequest(
                "Forged trip",
                "Paris",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 3),
                null,
                null,
                TripVisibility.PRIVATE);

        mockMvc.perform(post("/api/trips")
                        .with(as(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(request)))
                .andExpect(status().isForbidden());
    }

    // --- CORS ---

    @Test
    void corsPreflight_fromFrontendOrigin_isAllowed() throws Exception {
        mockMvc.perform(options("/api/trips")
                        .header(HttpHeaders.ORIGIN, FRONTEND_ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, FRONTEND_ORIGIN))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
    }

    @Test
    void corsPreflight_fromUnknownOrigin_isRejected() throws Exception {
        mockMvc.perform(options("/api/trips")
                        .header(HttpHeaders.ORIGIN, "https://evil.example.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    // --- Security headers ---

    @Test
    void responses_includeSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")));
    }

    // --- Input handling ---

    @Test
    void userSearch_withSqlInjectionPayload_isTreatedAsPlainText() throws Exception {
        UserAccount alice = createUser("Alice");
        createUser("Bob");

        mockMvc.perform(get("/api/users")
                        .param("q", "' OR '1'='1")
                        .with(as(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void userEndpoints_neverExposePasswordHashes() throws Exception {
        UserAccount alice = createUser("Alice");
        UserAccount bob = createUser("Bob");

        String search = mockMvc.perform(get("/api/users").param("q", "bob").with(as(alice)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String profile = mockMvc.perform(get("/api/users/{id}", bob.getId()).with(as(alice)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        for (String body : new String[] {search, profile}) {
            assertFalse(body.contains("password"), "response leaked password field: " + body);
            assertFalse(body.contains("$2a$"), "response leaked a BCrypt hash: " + body);
        }
    }
}
