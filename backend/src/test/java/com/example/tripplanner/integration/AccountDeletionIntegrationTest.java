package com.example.tripplanner.integration;

import com.example.tripplanner.dto.LoginRequest;
import com.example.tripplanner.model.Availability;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.ExpenseSplit;
import com.example.tripplanner.model.Follow;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripInvitation;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.model.UserRole;
import com.example.tripplanner.repository.AvailabilityRepository;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.ExpenseSplitRepository;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.TripInvitationRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Deleting an account has to clear out everything that points at the user
 * first. Runs on the in-memory database and rolls back after each test.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AccountDeletionIntegrationTest {

    private static final String PASSWORD = "Password123!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private TripMemberRepository tripMemberRepository;

    @Autowired
    private TripItemRepository tripItemRepository;

    @Autowired
    private TripInvitationRepository tripInvitationRepository;

    @Autowired
    private AvailabilityRepository availabilityRepository;

    @Autowired
    private ExpenseRepository expenseRepository;

    @Autowired
    private ExpenseSplitRepository expenseSplitRepository;

    @Autowired
    private FollowRepository followRepository;

    @Test
    void deleteAccount_removesUsersDataAndKeepsOtherPeoplesTrips() throws Exception {
        UserAccount dana = createUser("Dana");
        UserAccount ben = createUser("Ben");
        UserAccount cleo = createUser("Cleo");

        // Dana's own trip, shared with Ben
        Trip danasTrip = createTrip("Dana's trip", dana);
        addMember(danasTrip, ben);
        addItem(danasTrip);
        addAvailability(danasTrip, ben);
        addExpense(danasTrip, ben, dana, ben);
        invite(danasTrip, dana, cleo);

        // Ben's trip, which Dana joined
        Trip bensTrip = createTrip("Ben's trip", ben);
        addMember(bensTrip, dana);
        addAvailability(bensTrip, dana);
        addAvailability(bensTrip, ben);
        Expense paidByDana = addExpense(bensTrip, dana, dana, ben);
        Expense paidByBen = addExpense(bensTrip, ben, dana, ben);

        // Cleo's trip, with a pending invitation for Dana
        Trip cleosTrip = createTrip("Cleo's trip", cleo);
        invite(cleosTrip, cleo, dana);

        follow(dana, ben);
        follow(ben, dana);
        follow(ben, cleo);

        mockMvc.perform(delete("/api/auth/me")
                        .with(user(dana.getEmail()))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        // Send the deletes to the database now, so a foreign key problem fails here
        entityManager.flush();
        entityManager.clear();

        assertThat(userAccountRepository.existsById(dana.getId())).isFalse();

        // Dana's trip is gone, along with everything in it
        assertThat(tripRepository.existsById(danasTrip.getId())).isFalse();
        assertThat(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(danasTrip.getId())).isEmpty();
        assertThat(expenseRepository.findByTripIdOrderByCreatedAtDesc(danasTrip.getId())).isEmpty();
        assertThat(tripInvitationRepository.findByTripId(danasTrip.getId())).isEmpty();

        // Ben's trip stays, without Dana or the expense she paid for
        assertThat(tripRepository.existsById(bensTrip.getId())).isTrue();
        assertThat(tripMemberRepository.findByTripIdOrderByJoinedAtAsc(bensTrip.getId()))
                .extracting(member -> member.getUser().getId())
                .containsExactly(ben.getId());
        assertThat(availabilityRepository.findByTripIdOrderByDateAscStartTimeAsc(bensTrip.getId()))
                .extracting(slot -> slot.getUser().getId())
                .containsExactly(ben.getId());
        assertThat(expenseRepository.existsById(paidByDana.getId())).isFalse();
        assertThat(expenseRepository.findByTripIdOrderByCreatedAtDesc(bensTrip.getId()))
                .extracting(Expense::getId)
                .containsExactly(paidByBen.getId());
        assertThat(expenseSplitRepository.findByExpenseIdOrderByIdAsc(paidByBen.getId()))
                .extracting(split -> split.getUser().getId())
                .containsExactly(ben.getId());

        // Cleo's trip stays, and the invitation to Dana is gone
        assertThat(tripRepository.existsById(cleosTrip.getId())).isTrue();
        assertThat(tripInvitationRepository.findByTripId(cleosTrip.getId())).isEmpty();

        // Only follows between the remaining users are left
        assertThat(followRepository.findByFollowerIdOrderByCreatedAtDesc(ben.getId()))
                .extracting(follow -> follow.getFollowing().getId())
                .containsExactly(cleo.getId());
        assertThat(followRepository.findByFollowingIdOrderByCreatedAtDesc(ben.getId())).isEmpty();
    }

    @Test
    void deleteAccount_thenLoggingInAgainFails() throws Exception {
        UserAccount dana = createUser("Dana");
        createTrip("Dana's trip", dana);

        mockMvc.perform(delete("/api/auth/me")
                        .with(user(dana.getEmail()))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(dana.getEmail(), PASSWORD))))
                .andExpect(status().isUnauthorized());
    }

    private UserAccount createUser(String name) {
        UserAccount account = new UserAccount();
        account.setName(name);
        account.setEmail(name.toLowerCase() + "-deletion@example.com");
        account.setPasswordHash(passwordEncoder.encode(PASSWORD));
        account.setRole(UserRole.USER);
        return userAccountRepository.save(account);
    }

    private Trip createTrip(String name, UserAccount owner) {
        Trip trip = new Trip();
        trip.setName(name);
        trip.setDestination("Tokyo");
        trip.setStartDate(LocalDate.of(2027, 4, 10));
        trip.setEndDate(LocalDate.of(2027, 4, 17));
        tripRepository.save(trip);

        saveMembership(trip, owner, TripMemberRole.OWNER);
        return trip;
    }

    private void addMember(Trip trip, UserAccount account) {
        saveMembership(trip, account, TripMemberRole.MEMBER);
    }

    private void saveMembership(Trip trip, UserAccount account, TripMemberRole role) {
        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(account);
        membership.setRole(role);
        tripMemberRepository.save(membership);
    }

    private void addItem(Trip trip) {
        TripItem item = new TripItem();
        item.setTrip(trip);
        item.setTitle("Senso-ji");
        item.setItemType("Attraction");
        item.setItemDate(LocalDate.of(2027, 4, 11));
        tripItemRepository.save(item);
    }

    private void addAvailability(Trip trip, UserAccount account) {
        Availability slot = new Availability();
        slot.setTrip(trip);
        slot.setUser(account);
        slot.setDate(LocalDate.of(2027, 4, 11));
        slot.setStartTime(LocalTime.of(10, 0));
        slot.setEndTime(LocalTime.of(14, 0));
        availabilityRepository.save(slot);
    }

    private Expense addExpense(Trip trip, UserAccount paidBy, UserAccount... splitBetween) {
        Expense expense = new Expense();
        expense.setTrip(trip);
        expense.setPaidBy(paidBy);
        expense.setCreatedBy(paidBy);
        expense.setTitle("Dinner");
        expense.setTotalAmount(new BigDecimal("100.00"));
        expenseRepository.save(expense);

        BigDecimal share = expense.getTotalAmount()
                .divide(BigDecimal.valueOf(splitBetween.length), 2, RoundingMode.HALF_UP);
        for (UserAccount account : splitBetween) {
            ExpenseSplit split = new ExpenseSplit();
            split.setExpense(expense);
            split.setUser(account);
            split.setAmount(share);
            expenseSplitRepository.save(split);
        }
        return expense;
    }

    private void invite(Trip trip, UserAccount inviter, UserAccount invitee) {
        TripInvitation invitation = new TripInvitation();
        invitation.setTrip(trip);
        invitation.setInviter(inviter);
        invitation.setInvitee(invitee);
        tripInvitationRepository.save(invitation);
    }

    private void follow(UserAccount follower, UserAccount following) {
        Follow follow = new Follow();
        follow.setFollower(follower);
        follow.setFollowing(following);
        followRepository.save(follow);
    }
}
