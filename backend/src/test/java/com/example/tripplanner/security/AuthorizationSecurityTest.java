package com.example.tripplanner.security;

import com.example.tripplanner.dto.CopyTripRequest;
import com.example.tripplanner.dto.CreateAvailabilityRequest;
import com.example.tripplanner.dto.CreateExpenseRequest;
import com.example.tripplanner.dto.CreateTripInvitationRequest;
import com.example.tripplanner.dto.CreateTripItemRequest;
import com.example.tripplanner.dto.UpdateTripVisibilityRequest;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthorizationSecurityTest extends SecurityTestSupport {

    private UserAccount owner;
    private UserAccount member;
    private UserAccount outsider;

    @BeforeEach
    void setUp() {
        owner = createUser("Owner");
        member = createUser("Member");
        outsider = createUser("Outsider");
    }

    // --- Roles ---

    @Test
    void adminTemplates_withoutLogin_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/templates"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminTemplates_asNormalUser_returns403() throws Exception {
        mockMvc.perform(get("/api/admin/templates").with(as(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminTemplates_asAdmin_returns200() throws Exception {
        UserAccount admin = createAdmin("Admin");

        mockMvc.perform(get("/api/admin/templates").with(as(admin)))
                .andExpect(status().isOk());
    }

    // --- Trip visibility ---

    @Test
    void privateTrip_viewedByNonMember_returns403() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);

        mockMvc.perform(get("/api/trips/{id}", tripId).with(as(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void privateTrip_viewedByMember_returns200() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);

        mockMvc.perform(get("/api/trips/{id}", tripId).with(as(member)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(tripId));
    }

    @Test
    void publicTrip_viewedByNonMember_returns200() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PUBLIC);

        mockMvc.perform(get("/api/trips/{id}", tripId).with(as(outsider)))
                .andExpect(status().isOk());
    }

    @Test
    void privateTrip_cannotBeCopiedByNonMember() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);

        mockMvc.perform(post("/api/trips/{id}/copy", tripId)
                        .with(as(outsider))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new CopyTripRequest("Stolen trip", LocalDate.of(2027, 1, 1)))))
                .andExpect(status().isForbidden());
    }

    // --- Owner-only actions ---

    @Test
    void deleteTrip_byMemberWhoIsNotOwner_returns403AndKeepsTrip() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);

        mockMvc.perform(delete("/api/trips/{id}", tripId)
                        .with(as(member))
                        .with(csrf()))
                .andExpect(status().isForbidden());

        assertTrue(tripRepository.existsById(tripId));
    }

    @Test
    void deleteTrip_byOwner_returns204() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);

        mockMvc.perform(delete("/api/trips/{id}", tripId)
                        .with(as(owner))
                        .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void changeVisibility_byNonOwner_returns403() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);

        mockMvc.perform(put("/api/trips/{id}/visibility", tripId)
                        .with(as(member))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new UpdateTripVisibilityRequest(TripVisibility.PUBLIC))))
                .andExpect(status().isForbidden());
    }

    @Test
    void removeMember_byNonOwner_returns403() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        UserAccount otherMember = createUser("OtherMember");
        addMember(tripId, member);
        addMember(tripId, otherMember);

        mockMvc.perform(delete("/api/trips/{tripId}/members/{userId}", tripId, otherMember.getId())
                        .with(as(member))
                        .with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void invite_byNonOwner_isRejected() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);

        mockMvc.perform(post("/api/invitations/trips/{tripId}", tripId)
                        .with(as(member))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new CreateTripInvitationRequest(outsider.getId()))))
                .andExpect(status().isBadRequest());
    }

    // --- Activities ---

    @Test
    void activities_ofPrivateTrip_areHiddenFromNonMember() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);

        mockMvc.perform(get("/api/trips/{tripId}/items", tripId).with(as(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void addActivity_byNonMember_returns403() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PUBLIC);

        mockMvc.perform(post("/api/trips/{tripId}/items", tripId)
                        .with(as(outsider))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(activity("Sneaky activity"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void activity_fromAnotherTrip_cannotBeEditedThroughOwnTrip() throws Exception {
        Long ownTrip = createTrip(owner, TripVisibility.PRIVATE);
        Long otherTrip = createTrip(outsider, TripVisibility.PRIVATE);
        Long otherItem = idFrom(mockMvc.perform(post("/api/trips/{tripId}/items", otherTrip)
                        .with(as(outsider))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(activity("Original title"))))
                .andExpect(status().isCreated())
                .andReturn());

        // The owner is a member of ownTrip, but the item belongs to otherTrip.
        mockMvc.perform(put("/api/trips/{tripId}/items/{itemId}", ownTrip, otherItem)
                        .with(as(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(activity("Hijacked title"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/trips/{tripId}/items/{itemId}", otherTrip, otherItem).with(as(outsider)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Original title"));
    }

    // --- Expenses and availability ---

    @Test
    void expenses_ofTrip_areHiddenFromNonMember() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PUBLIC);

        mockMvc.perform(get("/api/expenses/trips/{tripId}", tripId).with(as(outsider)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.membership").value("You must be a member of this trip"));
    }

    @Test
    void expense_cannotBeDeletedByMemberWhoDidNotCreateIt() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);
        CreateExpenseRequest expense = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("300.00"),
                owner.getId(),
                List.of(owner.getId(), member.getId()),
                LocalDate.of(2026, 12, 2),
                null,
                null);
        Long expenseId = idFrom(mockMvc.perform(post("/api/expenses/trips/{tripId}", tripId)
                        .with(as(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense)))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(delete("/api/expenses/{expenseId}", expenseId)
                        .with(as(member))
                        .with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void availability_ofTrip_isHiddenFromNonMember() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PUBLIC);

        mockMvc.perform(get("/api/availability/trips/{tripId}", tripId).with(as(outsider)))
                .andExpect(status().isForbidden());
    }

    @Test
    void availability_cannotBeDeletedByAnotherMember() throws Exception {
        Long tripId = createTrip(owner, TripVisibility.PRIVATE);
        addMember(tripId, member);
        MvcResult created = mockMvc.perform(post("/api/availability/trips/{tripId}", tripId)
                        .with(as(owner))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(new CreateAvailabilityRequest(
                                LocalDate.of(2026, 12, 3), LocalTime.of(9, 0), LocalTime.of(12, 0)))))
                .andExpect(status().isCreated())
                .andReturn();

        mockMvc.perform(delete("/api/availability/{id}", idFrom(created))
                        .with(as(member))
                        .with(csrf()))
                .andExpect(status().isForbidden());
    }

    private CreateTripItemRequest activity(String title) {
        return new CreateTripItemRequest(
                title,
                "ACTIVITY",
                "Shibuya",
                LocalDate.of(2026, 12, 2),
                LocalTime.of(10, 0),
                null,
                null);
    }
}
