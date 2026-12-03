package com.example.tripplanner.contract;

import au.com.dius.pact.provider.junit5.HttpTestTarget;
import au.com.dius.pact.provider.junit5.PactVerificationContext;
import au.com.dius.pact.provider.junit5.PactVerificationInvocationContextProvider;
import au.com.dius.pact.provider.junitsupport.Provider;
import au.com.dius.pact.provider.junitsupport.State;
import au.com.dius.pact.provider.junitsupport.StateChangeAction;
import au.com.dius.pact.provider.junitsupport.loader.PactFolder;
import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.TripResponse;
import org.apache.hc.core5.http.HttpRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.TestTemplate;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Provider side of the frontend/backend contract.
 *
 * Replays every interaction in /pacts (written by the frontend's
 * `npm run test:pact`) against the real API and fails if a response no longer
 * matches what the frontend expects. Uses an in-memory H2 database so it runs
 * without Postgres.
 */
@Provider("trip-planner-backend")
@PactFolder("../pacts")
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.datasource.url=jdbc:h2:mem:pact;DB_CLOSE_DELAY=-1",
                "spring.datasource.driver-class-name=org.h2.Driver",
                "spring.datasource.username=sa",
                "spring.datasource.password=",
                "spring.jpa.hibernate.ddl-auto=create-drop"
        })
class TripPactProviderTest {

    private static final String PASSWORD = "password123";

    @LocalServerPort
    private int port;

    private RestClient client;

    private String sessionCookie;

    private String csrfHeader;

    private String csrfToken;

    @BeforeEach
    void setUp(PactVerificationContext context) {
        context.setTarget(new HttpTestTarget("localhost", port));

        client = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .requestFactory(new JdkClientHttpRequestFactory())
                .build();

        sessionCookie = registerAndLogIn();
        fetchCsrfToken();
    }

    @TestTemplate
    @ExtendWith(PactVerificationInvocationContextProvider.class)
    void verifyContract(PactVerificationContext context, HttpRequest request) {
        // The contract doesn't include auth, so every replayed request is sent
        // as the user who was logged in for this interaction.
        request.setHeader(HttpHeaders.COOKIE, sessionCookie);
        context.verifyInteraction();
    }

    @State(value = "a user with one trip", action = StateChangeAction.SETUP)
    Map<String, Object> userWithOneTrip() {
        CreateTripRequest trip = new CreateTripRequest(
                "Japan 2026",
                "Nagasaki, Japan",
                LocalDate.of(2026, 10, 21),
                LocalDate.of(2026, 10, 31),
                "Besties trip",
                "https://example.com/cover.jpg");

        TripResponse created = client.post()
                .uri("/api/trips")
                .header(HttpHeaders.COOKIE, sessionCookie)
                .header(csrfHeader, csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(trip)
                .retrieve()
                .body(TripResponse.class);

        // Fills ${tripId} in the contract's request path and expected body.
        return Map.of("tripId", created.id());
    }

    @State("trip 999999 does not exist")
    void tripDoesNotExist() {
        // Nothing to set up: the database starts empty.
    }

    private String registerAndLogIn() {
        // The CSRF token lives in the session, so register and login must
        // send the cookie from this first request.
        ResponseEntity<Map<String, String>> csrf = client.get()
                .uri("/api/auth/csrf")
                .retrieve()
                .toEntity(new ParameterizedTypeReference<>() {
                });
        String cookie = sessionCookieFrom(csrf.getHeaders());
        String csrfHeader = csrf.getBody().get("headerName");
        String csrfToken = csrf.getBody().get("token");

        String email = "pact-" + UUID.randomUUID() + "@example.com";

        client.post()
                .uri("/api/auth/register")
                .header(HttpHeaders.COOKIE, cookie)
                .header(csrfHeader, csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterRequest("Pact User", email, PASSWORD))
                .retrieve()
                .toBodilessEntity();

        ResponseEntity<Void> login = client.post()
                .uri("/api/auth/login")
                .header(HttpHeaders.COOKIE, cookie)
                .header(csrfHeader, csrfToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(email, PASSWORD))
                .retrieve()
                .toBodilessEntity();

        // Login may issue a new session id; otherwise the existing one is now authenticated.
        String loginCookie = sessionCookieFrom(login.getHeaders());
        return loginCookie != null ? loginCookie : cookie;
    }

    private void fetchCsrfToken() {
        // Login gives the session a new id, so ask for the token again with the
        // logged-in session's cookie before the state handlers POST.
        Map<String, String> csrf = client.get()
                .uri("/api/auth/csrf")
                .header(HttpHeaders.COOKIE, sessionCookie)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        csrfHeader = csrf.get("headerName");
        csrfToken = csrf.get("token");
    }

    private static String sessionCookieFrom(HttpHeaders headers) {
        List<String> setCookies = headers.getOrEmpty(HttpHeaders.SET_COOKIE);

        return setCookies.stream()
                .filter(value -> value.startsWith("JSESSIONID="))
                .map(value -> value.split(";", 2)[0])
                .findFirst()
                .orElse(null);
    }
}
