package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateExpenseRequest;
import com.example.tripplanner.dto.ExpenseBalanceResponse;
import com.example.tripplanner.dto.ExpenseResponse;
import com.example.tripplanner.dto.UpdateExpenseRequest;
import com.example.tripplanner.exception.ExpenseAccessDeniedException;
import com.example.tripplanner.exception.ExchangeRateUnavailableException;
import com.example.tripplanner.exception.ExpenseNotFoundException;
import com.example.tripplanner.exception.InvalidExpenseException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMembershipRequiredException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.ExpenseSplit;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.ExpenseSplitRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceTest {

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private ExpenseSplitRepository expenseSplitRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private TripItemRepository tripItemRepository;

    @Mock
    private ExchangeRateService exchangeRateService;

    @InjectMocks
    private ExpenseService expenseService;

    @BeforeEach
    void stubAudRate() {
        // most tests use AUD, which converts 1:1
        lenient().when(exchangeRateService.getRateToAud(eq("AUD"), any()))
                .thenReturn(BigDecimal.ONE);
    }

    @Test
    void createExpense_withValidRequest_createsEqualSplits() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount mia = createUser(2L, "Mia", "mia@test.com");

        UserAccount rudy = createUser(3L, "Rudy", "rudy@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L, 2L, 3L),
                LocalDate.of(2099, 10, 2),
                "Tokyo hotel",
                null);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 2L))
                .thenReturn(true);

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 3L))
                .thenReturn(true);

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(kyle));

        when(userAccountRepository.findById(2L))
                .thenReturn(Optional.of(mia));

        when(userAccountRepository.findById(3L))
                .thenReturn(Optional.of(rudy));

        when(expenseRepository.save(any(Expense.class)))
                .thenAnswer(invocation -> {
                    Expense expense = invocation.getArgument(0);

                    expense.setId(10L);
                    expense.setCreatedAt(
                            LocalDateTime.of(
                                    2026, 9, 7, 12, 0));

                    return expense;
                });

        when(expenseSplitRepository.saveAll(any()))
                .thenAnswer(invocation -> {
                    List<ExpenseSplit> splits = invocation.getArgument(0);

                    for (int i = 0; i < splits.size(); i++) {
                        splits.get(i).setId((long) i + 1);
                    }

                    return splits;
                });

        ExpenseResponse response = expenseService.createExpense(
                1L,
                "kyle@test.com",
                request);

        assertEquals(10L, response.id());
        assertEquals("Hotel", response.title());
        assertEquals(
                new BigDecimal("600.00"),
                response.totalAmount());

        assertEquals(1L, response.paidByUserId());
        assertEquals(1L, response.createdByUserId());

        assertEquals(3, response.splits().size());

        assertEquals(
                new BigDecimal("200.00"),
                response.splits().get(0).amount());

        assertEquals(
                new BigDecimal("200.00"),
                response.splits().get(1).amount());

        assertEquals(
                new BigDecimal("200.00"),
                response.splits().get(2).amount());

        verify(expenseRepository)
                .save(any(Expense.class));

        verify(expenseSplitRepository)
                .saveAll(any());
    }

    @Test
    void createExpense_whenAmountDoesNotDivideEvenly_distributesRemainder() {
        Trip trip = createTrip();

        UserAccount user1 = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount user2 = createUser(2L, "Mia", "mia@test.com");

        UserAccount user3 = createUser(3L, "Rudy", "rudy@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Dinner",
                new BigDecimal("100.00"),
                1L,
                List.of(1L, 2L, 3L),
                LocalDate.of(2099, 10, 2),
                null,
                null);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user1));

        when(tripMemberRepository
                .existsByTripIdAndUserId(
                        any(),
                        any()))
                .thenReturn(true);

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(user1));

        when(userAccountRepository.findById(2L))
                .thenReturn(Optional.of(user2));

        when(userAccountRepository.findById(3L))
                .thenReturn(Optional.of(user3));

        when(expenseRepository.save(any()))
                .thenAnswer(invocation -> {
                    Expense expense = invocation.getArgument(0);

                    expense.setId(10L);
                    expense.setCreatedAt(
                            LocalDateTime.now());

                    return expense;
                });

        when(expenseSplitRepository.saveAll(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ExpenseResponse response = expenseService.createExpense(
                1L,
                "kyle@test.com",
                request);

        assertEquals(
                new BigDecimal("33.34"),
                response.splits().get(0).amount());

        assertEquals(
                new BigDecimal("33.33"),
                response.splits().get(1).amount());

        assertEquals(
                new BigDecimal("33.33"),
                response.splits().get(2).amount());
    }

    @Test
    void createExpense_whenCreatorIsNotTripMember_throws403() {
        Trip trip = createTrip();

        UserAccount user = createUser(1L, "Kyle", "kyle@test.com");

        CreateExpenseRequest request = validRequest();

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(false);

        TripMembershipRequiredException exception = assertThrows(
                TripMembershipRequiredException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));

        assertEquals(
                "You must be a member of this trip",
                exception.getMessage());

        verify(
                expenseRepository,
                never()).save(any());
    }

    @Test
    void createExpense_whenParticipantIdsContainDuplicates_throws400() {
        Trip trip = createTrip();

        UserAccount user = createUser(1L, "Kyle", "kyle@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L, 1L),
                LocalDate.of(2099, 10, 2),
                null,
                null);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(user));

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void createExpense_whenParticipantIsNotTripMember_throws400() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount outsider = createUser(2L, "Outsider", "outside@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("600.00"),
                1L,
                List.of(1L, 2L),
                LocalDate.of(2099, 10, 2),
                null,
                null);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(kyle));

        when(userAccountRepository.findById(2L))
                .thenReturn(Optional.of(outsider));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 2L))
                .thenReturn(false);

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void createExpense_whenExpenseDateOutsideTrip_throws400() {
        Trip trip = createTrip();

        UserAccount user = createUser(1L, "Kyle", "kyle@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("100.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 10),
                null,
                null);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));
    }

    @Test
    void getTripExpenses_whenMember_returnsExpensesWithSplits() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount mia = createUser(2L, "Mia", "mia@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                kyle,
                kyle,
                new BigDecimal("100.00"));

        ExpenseSplit split1 = createSplit(
                1L,
                expense,
                kyle,
                new BigDecimal("50.00"));

        ExpenseSplit split2 = createSplit(
                2L,
                expense,
                mia,
                new BigDecimal("50.00"));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(expenseRepository
                .findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(expense));

        when(expenseSplitRepository
                .findByExpenseIdOrderByIdAsc(10L))
                .thenReturn(
                        List.of(split1, split2));

        List<ExpenseResponse> response = expenseService.getTripExpenses(
                1L,
                "kyle@test.com");

        assertEquals(1, response.size());
        assertEquals(10L, response.get(0).id());
        assertEquals(2, response.get(0).splits().size());

        // saved before currencies existed, so it reads back as AUD
        assertEquals("AUD", response.get(0).currency());
        assertEquals(
                response.get(0).totalAmount(),
                response.get(0).originalAmount());
    }

    @Test
    void updateExpense_whenCreator_updatesExpenseAndRebuildsSplits() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount mia = createUser(2L, "Mia", "mia@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                kyle,
                kyle,
                new BigDecimal("100.00"));

        TripMember membership = createMembership(
                trip,
                kyle,
                TripMemberRole.MEMBER);

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Updated Hotel",
                new BigDecimal("300.00"),
                1L,
                List.of(1L, 2L),
                LocalDate.of(2099, 10, 3),
                "Updated",
                null);

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(expenseRepository.findById(10L))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(1L, 1L))
                .thenReturn(Optional.of(membership));

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(kyle));

        when(userAccountRepository.findById(2L))
                .thenReturn(Optional.of(mia));

        when(tripMemberRepository
                .existsByTripIdAndUserId(
                        any(),
                        any()))
                .thenReturn(true);

        when(expenseRepository.save(expense))
                .thenReturn(expense);

        when(expenseSplitRepository.saveAll(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ExpenseResponse response = expenseService.updateExpense(
                10L,
                "kyle@test.com",
                request);

        assertEquals(
                "Updated Hotel",
                response.title());

        assertEquals(
                new BigDecimal("300.00"),
                response.totalAmount());

        assertEquals(2, response.splits().size());

        assertEquals(
                new BigDecimal("150.00"),
                response.splits().get(0).amount());

        verify(expenseSplitRepository)
                .deleteByExpenseId(10L);

        verify(expenseSplitRepository)
                .flush();

        verify(expenseSplitRepository)
                .saveAll(any());
    }

    @Test
    void updateExpense_whenTripOwnerButNotCreator_isAllowed() {
        Trip trip = createTrip();

        UserAccount owner = createUser(1L, "Owner", "owner@test.com");

        UserAccount creator = createUser(2L, "Creator", "creator@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                creator,
                creator,
                new BigDecimal("100.00"));

        TripMember ownerMembership = createMembership(
                trip,
                owner,
                TripMemberRole.OWNER);

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Edited by owner",
                new BigDecimal("100.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                null);

        when(userAccountRepository
                .findByEmailIgnoreCase("owner@test.com"))
                .thenReturn(Optional.of(owner));

        when(expenseRepository.findById(10L))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(1L, 1L))
                .thenReturn(Optional.of(ownerMembership));

        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(owner));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(expenseRepository.save(expense))
                .thenReturn(expense);

        when(expenseSplitRepository.saveAll(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ExpenseResponse response = expenseService.updateExpense(
                10L,
                "owner@test.com",
                request);

        assertEquals(
                "Edited by owner",
                response.title());
    }

    @Test
    void updateExpense_whenRegularMemberDidNotCreateExpense_throws403() {
        Trip trip = createTrip();

        UserAccount creator = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount other = createUser(2L, "Mia", "mia@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                creator,
                creator,
                new BigDecimal("100.00"));

        TripMember membership = createMembership(
                trip,
                other,
                TripMemberRole.MEMBER);

        when(userAccountRepository
                .findByEmailIgnoreCase("mia@test.com"))
                .thenReturn(Optional.of(other));

        when(expenseRepository.findById(10L))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(1L, 2L))
                .thenReturn(Optional.of(membership));

        assertThrows(
                ExpenseAccessDeniedException.class,
                () -> expenseService.updateExpense(
                        10L,
                        "mia@test.com",
                        new UpdateExpenseRequest(
                                "Changed",
                                new BigDecimal("100.00"),
                                1L,
                                List.of(1L),
                                LocalDate.of(2099, 10, 2),
                                null,
                                null)));

        verify(
                expenseRepository,
                never()).save(any());
    }

    @Test
    void updateExpense_whenExpenseDoesNotExist_throws404() {
        UserAccount user = createUser(1L, "Kyle", "kyle@test.com");

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(user));

        when(expenseRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ExpenseNotFoundException.class,
                () -> expenseService.updateExpense(
                        99L,
                        "kyle@test.com",
                        new UpdateExpenseRequest(
                                "Hotel",
                                new BigDecimal("100.00"),
                                1L,
                                List.of(1L),
                                LocalDate.of(2099, 10, 2),
                                null,
                                null)));
    }

    @Test
    void deleteExpense_whenCreator_deletesSplitsAndExpense() {
        Trip trip = createTrip();

        UserAccount creator = createUser(1L, "Kyle", "kyle@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                creator,
                creator,
                new BigDecimal("100.00"));

        TripMember membership = createMembership(
                trip,
                creator,
                TripMemberRole.MEMBER);

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(creator));

        when(expenseRepository.findById(10L))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(1L, 1L))
                .thenReturn(Optional.of(membership));

        expenseService.deleteExpense(
                10L,
                "kyle@test.com");

        verify(expenseSplitRepository)
                .deleteByExpenseId(10L);

        verify(expenseRepository)
                .delete(expense);
    }

    @Test
    void getTripBalances_calculatesPaidOwedAndNetBalance() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount mia = createUser(2L, "Mia", "mia@test.com");

        UserAccount rudy = createUser(3L, "Rudy", "rudy@test.com");

        TripMember member1 = createMembership(
                trip,
                kyle,
                TripMemberRole.OWNER);

        TripMember member2 = createMembership(
                trip,
                mia,
                TripMemberRole.MEMBER);

        TripMember member3 = createMembership(
                trip,
                rudy,
                TripMemberRole.MEMBER);

        Expense expense = createExpense(
                10L,
                trip,
                kyle,
                kyle,
                new BigDecimal("600.00"));

        ExpenseSplit split1 = createSplit(
                1L,
                expense,
                kyle,
                new BigDecimal("200.00"));

        ExpenseSplit split2 = createSplit(
                2L,
                expense,
                mia,
                new BigDecimal("200.00"));

        ExpenseSplit split3 = createSplit(
                3L,
                expense,
                rudy,
                new BigDecimal("200.00"));

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        when(tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(1L))
                .thenReturn(
                        List.of(
                                member1,
                                member2,
                                member3));

        when(expenseRepository
                .findByTripIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(expense));

        when(expenseSplitRepository
                .findByExpenseIdOrderByIdAsc(10L))
                .thenReturn(
                        List.of(
                                split1,
                                split2,
                                split3));

        List<ExpenseBalanceResponse> balances = expenseService.getTripBalances(
                1L,
                "kyle@test.com");

        assertEquals(3, balances.size());

        assertEquals(
                new BigDecimal("600.00"),
                balances.get(0).totalPaid());

        assertEquals(
                new BigDecimal("200.00"),
                balances.get(0).totalOwed());

        assertEquals(
                new BigDecimal("400.00"),
                balances.get(0).netBalance());

        assertEquals(
                new BigDecimal("-200.00"),
                balances.get(1).netBalance());

        assertEquals(
                new BigDecimal("-200.00"),
                balances.get(2).netBalance());
    }

    @Test
    void createExpense_whenTripHasEnded_throwsTripEnded() {
        Trip trip = createEndedTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);

        assertThrows(
                TripEndedException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        validRequest()));

        verify(expenseRepository, never())
                .save(any());
    }

    @Test
    void deleteExpense_whenTripHasEnded_throwsTripEnded() {
        Trip trip = createEndedTrip();

        UserAccount creator = createUser(1L, "Kyle", "kyle@test.com");

        Expense expense = createExpense(
                10L,
                trip,
                creator,
                creator,
                new BigDecimal("100.00"));

        TripMember membership = createMembership(
                trip,
                creator,
                TripMemberRole.MEMBER);

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(creator));

        when(expenseRepository.findById(10L))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(1L, 1L))
                .thenReturn(Optional.of(membership));

        assertThrows(
                TripEndedException.class,
                () -> expenseService.deleteExpense(
                        10L,
                        "kyle@test.com"));

        verify(expenseRepository, never())
                .delete(any());
    }

    @Test
    void createExpense_withoutCurrency_savesItAsAud() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        stubTripWithMembers(trip, kyle);
        stubSaves();

        ExpenseResponse response = expenseService.createExpense(
                1L,
                "kyle@test.com",
                validRequest());

        assertEquals("AUD", response.currency());
        assertEquals(new BigDecimal("100.00"), response.originalAmount());
        assertEquals(new BigDecimal("100.00"), response.totalAmount());
    }

    @Test
    void createExpense_inForeignCurrency_convertsToAudBeforeSplitting() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        UserAccount mia = createUser(2L, "Mia", "mia@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Ramen",
                new BigDecimal("3000.00"),
                1L,
                List.of(1L, 2L),
                LocalDate.of(2099, 10, 2),
                null,
                "jpy");

        stubTripWithMembers(trip, kyle, mia);
        stubSaves();

        when(exchangeRateService.getRateToAud(
                "JPY",
                LocalDate.of(2099, 10, 2)))
                .thenReturn(new BigDecimal("0.0090538"));

        ExpenseResponse response = expenseService.createExpense(
                1L,
                "kyle@test.com",
                request);

        // 3000 x 0.0090538 = 27.1614, rounded to the cent
        assertEquals(new BigDecimal("27.16"), response.totalAmount());
        assertEquals("JPY", response.currency());
        assertEquals(new BigDecimal("3000.00"), response.originalAmount());
        assertEquals(new BigDecimal("0.0090538"), response.exchangeRate());

        assertEquals(
                new BigDecimal("13.58"),
                response.splits().get(0).amount());

        assertEquals(
                new BigDecimal("13.58"),
                response.splits().get(1).amount());
    }

    @Test
    void createExpense_whenConvertedAmountIsUnderOneCent_throws400() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Chewing gum",
                new BigDecimal("50.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                "IDR");

        stubTripWithMembers(trip, kyle);

        when(exchangeRateService.getRateToAud(
                "IDR",
                LocalDate.of(2099, 10, 2)))
                .thenReturn(new BigDecimal("0.000079599"));

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));

        verify(expenseRepository, never())
                .save(any());
    }

    @Test
    void createExpense_whenExchangeRateIsUnavailable_doesNotSave() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        CreateExpenseRequest request = new CreateExpenseRequest(
                "Ramen",
                new BigDecimal("3000.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                "JPY");

        stubTripWithMembers(trip, kyle);

        when(exchangeRateService.getRateToAud(
                "JPY",
                LocalDate.of(2099, 10, 2)))
                .thenThrow(new ExchangeRateUnavailableException("JPY", null));

        assertThrows(
                ExchangeRateUnavailableException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));

        verify(expenseRepository, never())
                .save(any());
    }

    @Test
    void updateExpense_whenCurrencyAndDateUnchanged_keepsTheSavedRate() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        Expense expense = createJpyExpense(trip, kyle);

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Ramen and gyoza",
                new BigDecimal("6000.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                "JPY");

        stubUpdateOf(expense, kyle);

        ExpenseResponse response = expenseService.updateExpense(
                10L,
                "kyle@test.com",
                request);

        // 6000 x the saved 0.009 rate, not whatever the rate is today
        assertEquals(new BigDecimal("54.00"), response.totalAmount());
        assertEquals(new BigDecimal("6000.00"), response.originalAmount());

        verify(exchangeRateService, never())
                .getRateToAud(eq("JPY"), any());
    }

    @Test
    void updateExpense_whenCurrencyChanges_looksUpTheNewRate() {
        Trip trip = createTrip();

        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");

        Expense expense = createJpyExpense(trip, kyle);

        UpdateExpenseRequest request = new UpdateExpenseRequest(
                "Ramen",
                new BigDecimal("20.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                "USD");

        stubUpdateOf(expense, kyle);

        when(exchangeRateService.getRateToAud(
                "USD",
                LocalDate.of(2099, 10, 2)))
                .thenReturn(new BigDecimal("1.424"));

        ExpenseResponse response = expenseService.updateExpense(
                10L,
                "kyle@test.com",
                request);

        assertEquals("USD", response.currency());
        assertEquals(new BigDecimal("28.48"), response.totalAmount());
        assertEquals(new BigDecimal("1.424"), response.exchangeRate());
    }

    private void stubTripWithMembers(
            Trip trip,
            UserAccount... members) {

        when(tripRepository.findById(trip.getId()))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository
                .findByEmailIgnoreCase(members[0].getEmail()))
                .thenReturn(Optional.of(members[0]));

        when(tripMemberRepository
                .existsByTripIdAndUserId(any(), any()))
                .thenReturn(true);

        for (UserAccount member : members) {
            when(userAccountRepository.findById(member.getId()))
                    .thenReturn(Optional.of(member));
        }
    }

    private void stubSaves() {
        when(expenseRepository.save(any(Expense.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        when(expenseSplitRepository.saveAll(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    private void stubUpdateOf(
            Expense expense,
            UserAccount creator) {

        when(userAccountRepository
                .findByEmailIgnoreCase(creator.getEmail()))
                .thenReturn(Optional.of(creator));

        when(expenseRepository.findById(expense.getId()))
                .thenReturn(Optional.of(expense));

        when(tripMemberRepository
                .findByTripIdAndUserId(
                        expense.getTrip().getId(),
                        creator.getId()))
                .thenReturn(Optional.of(createMembership(
                        expense.getTrip(),
                        creator,
                        TripMemberRole.MEMBER)));

        when(userAccountRepository.findById(creator.getId()))
                .thenReturn(Optional.of(creator));

        when(tripMemberRepository
                .existsByTripIdAndUserId(any(), any()))
                .thenReturn(true);

        stubSaves();
    }

    // ¥3,000 saved at 0.009 AUD per yen
    private Expense createJpyExpense(
            Trip trip,
            UserAccount creator) {

        Expense expense = createExpense(
                10L,
                trip,
                creator,
                creator,
                new BigDecimal("27.00"));

        expense.setCurrency("JPY");
        expense.setOriginalAmount(new BigDecimal("3000.00"));
        expense.setExchangeRate(new BigDecimal("0.0090000000"));

        return expense;
    }

    private CreateExpenseRequest validRequest() {
        return new CreateExpenseRequest(
                "Hotel",
                new BigDecimal("100.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                null);
    }

    @Test
    void createExpense_withTripItemId_linksTheActivity() {
        Trip trip = createTrip();
        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");
        TripItem item = createTripItem(trip, new BigDecimal("40.00"));

        CreateExpenseRequest request = new CreateExpenseRequest(
                "teamLab Planets",
                new BigDecimal("40.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                null,
                5L);

        stubSingleMemberTrip(trip, kyle);
        when(tripItemRepository.findByIdAndTripId(5L, 1L))
                .thenReturn(Optional.of(item));
        when(expenseRepository.existsByTripItemId(5L))
                .thenReturn(false);
        stubSaves();

        ExpenseResponse response = expenseService.createExpense(
                1L,
                "kyle@test.com",
                request);

        assertEquals(5L, response.tripItemId());
    }

    @Test
    void createExpense_whenActivityAlreadyLogged_throwsAndDoesNotSave() {
        Trip trip = createTrip();
        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");
        TripItem item = createTripItem(trip, new BigDecimal("40.00"));

        CreateExpenseRequest request = new CreateExpenseRequest(
                "teamLab Planets",
                new BigDecimal("40.00"),
                1L,
                List.of(1L),
                LocalDate.of(2099, 10, 2),
                null,
                null,
                5L);

        stubSingleMemberTrip(trip, kyle);
        when(tripItemRepository.findByIdAndTripId(5L, 1L))
                .thenReturn(Optional.of(item));
        when(expenseRepository.existsByTripItemId(5L))
                .thenReturn(true);

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.createExpense(
                        1L,
                        "kyle@test.com",
                        request));

        verify(expenseRepository, never()).save(any(Expense.class));
    }

    @Test
    void logTripItemExpense_splitsTheCostBetweenEveryMemberPaidByMe() {
        Trip trip = createTrip();
        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");
        UserAccount mia = createUser(2L, "Mia", "mia@test.com");
        TripItem item = createTripItem(trip, new BigDecimal("90.00"));

        stubSingleMemberTrip(trip, kyle);
        when(tripMemberRepository.existsByTripIdAndUserId(1L, 2L))
                .thenReturn(true);
        when(userAccountRepository.findById(2L))
                .thenReturn(Optional.of(mia));
        when(tripMemberRepository.findByTripIdOrderByJoinedAtAsc(1L))
                .thenReturn(List.of(
                        createMember(trip, kyle),
                        createMember(trip, mia)));
        when(tripItemRepository.findByIdAndTripId(5L, 1L))
                .thenReturn(Optional.of(item));
        when(expenseRepository.existsByTripItemId(5L))
                .thenReturn(false);
        stubSaves();

        ExpenseResponse response = expenseService.logTripItemExpense(
                1L,
                5L,
                "kyle@test.com");

        assertEquals("teamLab Planets", response.title());
        assertEquals(new BigDecimal("90.00"), response.totalAmount());
        assertEquals(1L, response.paidByUserId());
        assertEquals(5L, response.tripItemId());
        assertEquals(LocalDate.of(2099, 10, 2), response.expenseDate());
        assertEquals(2, response.splits().size());
        assertEquals(
                new BigDecimal("45.00"),
                response.splits().get(0).amount());
    }

    @Test
    void logTripItemExpense_withoutEstimatedCost_throwsAndDoesNotSave() {
        Trip trip = createTrip();
        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");
        TripItem item = createTripItem(trip, null);

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));
        when(tripMemberRepository.existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);
        when(tripItemRepository.findByIdAndTripId(5L, 1L))
                .thenReturn(Optional.of(item));

        assertThrows(
                InvalidExpenseException.class,
                () -> expenseService.logTripItemExpense(
                        1L,
                        5L,
                        "kyle@test.com"));

        verify(expenseRepository, never()).save(any(Expense.class));
    }

    @Test
    void logTripItemExpense_whenTripHasEnded_throwsTripEnded() {
        Trip trip = createEndedTrip();
        UserAccount kyle = createUser(1L, "Kyle", "kyle@test.com");
        TripItem item = createTripItem(trip, new BigDecimal("45.00"));

        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));
        when(tripMemberRepository.existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);
        when(tripItemRepository.findByIdAndTripId(5L, 1L))
                .thenReturn(Optional.of(item));

        assertThrows(
                TripEndedException.class,
                () -> expenseService.logTripItemExpense(
                        1L,
                        5L,
                        "kyle@test.com"));

        verify(expenseRepository, never()).save(any(Expense.class));
    }

    // Kyle is the signed-in user and a member of trip 1.
    private void stubSingleMemberTrip(Trip trip, UserAccount kyle) {
        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));
        when(userAccountRepository
                .findByEmailIgnoreCase("kyle@test.com"))
                .thenReturn(Optional.of(kyle));
        when(tripMemberRepository.existsByTripIdAndUserId(1L, 1L))
                .thenReturn(true);
        when(userAccountRepository.findById(1L))
                .thenReturn(Optional.of(kyle));
    }

    private TripItem createTripItem(Trip trip, BigDecimal estimatedCost) {
        TripItem item = new TripItem();

        item.setId(5L);
        item.setTrip(trip);
        item.setTitle("teamLab Planets");
        item.setItemType("Attraction");
        item.setItemDate(LocalDate.of(2099, 10, 2));
        item.setEstimatedCost(estimatedCost);

        return item;
    }

    private TripMember createMember(Trip trip, UserAccount user) {
        TripMember member = new TripMember();

        member.setTrip(trip);
        member.setUser(user);
        member.setRole(TripMemberRole.MEMBER);

        return member;
    }

    private Trip createTrip() {
        Trip trip = new Trip();

        trip.setId(1L);
        trip.setName("Japan Trip");
        trip.setDestination("Tokyo");
        trip.setStartDate(
                LocalDate.of(2099, 10, 1));
        trip.setEndDate(
                LocalDate.of(2099, 10, 5));

        return trip;
    }

    private Trip createEndedTrip() {
        Trip trip = createTrip();

        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));

        return trip;
    }

    private UserAccount createUser(
            Long id,
            String name,
            String email) {

        UserAccount user = new UserAccount();

        user.setId(id);
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash("hashed");

        return user;
    }

    private TripMember createMembership(
            Trip trip,
            UserAccount user,
            TripMemberRole role) {

        TripMember member = new TripMember();

        member.setTrip(trip);
        member.setUser(user);
        member.setRole(role);

        return member;
    }

    private Expense createExpense(
            Long id,
            Trip trip,
            UserAccount paidBy,
            UserAccount createdBy,
            BigDecimal totalAmount) {

        Expense expense = new Expense();

        expense.setId(id);
        expense.setTrip(trip);
        expense.setPaidBy(paidBy);
        expense.setCreatedBy(createdBy);
        expense.setTitle("Hotel");
        expense.setTotalAmount(totalAmount);
        expense.setExpenseDate(
                LocalDate.of(2099, 10, 2));
        expense.setCreatedAt(
                LocalDateTime.of(
                        2026, 9, 7, 12, 0));

        return expense;
    }

    private ExpenseSplit createSplit(
            Long id,
            Expense expense,
            UserAccount user,
            BigDecimal amount) {

        ExpenseSplit split = new ExpenseSplit();

        split.setId(id);
        split.setExpense(expense);
        split.setUser(user);
        split.setAmount(amount);

        return split;
    }
}