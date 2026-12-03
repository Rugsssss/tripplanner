package com.example.tripplanner.security;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.model.UserRole;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Shared setup for the security tests. Boots the full application with the
 * real Spring Security filter chain on an in-memory database, and rolls back
 * after each test so tests do not affect each other.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
abstract class SecurityTestSupport {

    protected static final String PASSWORD = "Password123!";

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected UserAccountRepository userAccountRepository;

    @Autowired
    protected TripRepository tripRepository;

    @Autowired
    protected TripMemberRepository tripMemberRepository;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected UserAccount createUser(String name) {
        return saveUser(name, UserRole.USER);
    }

    protected UserAccount createAdmin(String name) {
        return saveUser(name, UserRole.ADMIN);
    }

    /** Signs the request in as the given user, the same way a session would. */
    protected RequestPostProcessor as(UserAccount account) {
        return user(account.getEmail())
                .roles(UserRole.orDefault(account.getRole()).name());
    }

    /** Creates a trip through the API so the owner membership is set up as usual. */
    protected Long createTrip(UserAccount owner, TripVisibility visibility) throws Exception {
        CreateTripRequest request = new CreateTripRequest(
                owner.getName() + "'s trip",
                "Tokyo",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 7),
                "Security test trip",
                null,
                visibility);

        MvcResult result = mockMvc.perform(post("/api/trips")
                        .with(as(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(request)))
                .andExpect(status().isCreated())
                .andReturn();

        return idFrom(result);
    }

    protected void addMember(Long tripId, UserAccount account) {
        TripMember membership = new TripMember();
        membership.setTrip(tripRepository.findById(tripId).orElseThrow());
        membership.setUser(account);
        membership.setRole(TripMemberRole.MEMBER);
        tripMemberRepository.save(membership);
    }

    protected String json(Object body) {
        return objectMapper.writeValueAsString(body);
    }

    protected Long idFrom(MvcResult result) throws Exception {
        return objectMapper
                .readTree(result.getResponse().getContentAsString())
                .get("id")
                .asLong();
    }

    private UserAccount saveUser(String name, UserRole role) {
        UserAccount account = new UserAccount();
        account.setName(name);
        account.setEmail(name.toLowerCase() + "@example.com");
        account.setPasswordHash(passwordEncoder.encode(PASSWORD));
        account.setRole(role);
        return userAccountRepository.save(account);
    }
}
