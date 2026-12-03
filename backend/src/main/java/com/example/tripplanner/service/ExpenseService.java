package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateExpenseRequest;
import com.example.tripplanner.dto.ExpenseResponse;
import com.example.tripplanner.dto.ExpenseSplitResponse;
import com.example.tripplanner.dto.UpdateExpenseRequest;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.ExpenseNotFoundException;
import com.example.tripplanner.exception.InvalidExpenseException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripItemNotFoundException;
import com.example.tripplanner.exception.TripMembershipRequiredException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.ExpenseSplit;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.ExpenseSplitRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;

import com.example.tripplanner.exception.ExpenseAccessDeniedException;

import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.tripplanner.dto.ExpenseBalanceResponse;

import java.util.LinkedHashMap;
import java.util.Map;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

//Is this person actually in the trip?
//Is the payer a member?
//Are all participants members?
//Are there duplicate participants?
//Does the expense date belong to this trip?
//How should the money actually be split?

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository expenseSplitRepository;
    private final TripRepository tripRepository;
    private final UserAccountRepository userAccountRepository;
    private final TripMemberRepository tripMemberRepository;
    private final TripItemRepository tripItemRepository;
    private final ExchangeRateService exchangeRateService;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ExpenseSplitRepository expenseSplitRepository,
            TripRepository tripRepository,
            UserAccountRepository userAccountRepository,
            TripMemberRepository tripMemberRepository,
            TripItemRepository tripItemRepository,
            ExchangeRateService exchangeRateService) {

        this.expenseRepository = expenseRepository;
        this.expenseSplitRepository = expenseSplitRepository;
        this.tripRepository = tripRepository;
        this.userAccountRepository = userAccountRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.tripItemRepository = tripItemRepository;
        this.exchangeRateService = exchangeRateService;
    }

    @Transactional
    public ExpenseResponse createExpense(
            Long tripId,
            String authenticatedEmail,
            CreateExpenseRequest request) {

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        requireTripMembership(
                tripId,
                authenticatedUser.getId());

        requireTripNotEnded(trip);

        validateExpenseDate(
                trip,
                request.expenseDate());

        BigDecimal originalAmount = normalizeAmount(request.totalAmount());

        String currency = ExchangeRateService.normalizeCurrency(request.currency());

        UserAccount paidBy = getTripMemberUser(
                tripId,
                request.paidByUserId());

        List<UserAccount> participants = getParticipants(
                tripId,
                request.participantUserIds());

        TripItem tripItem = getUnloggedTripItem(
                tripId,
                request.tripItemId());

        // looked up last so invalid requests never call the rate API
        BigDecimal exchangeRate = exchangeRateService.getRateToAud(
                currency,
                request.expenseDate());

        BigDecimal totalAmount = convertToAud(
                originalAmount,
                exchangeRate);

        Expense expense = new Expense();
        expense.setTrip(trip);
        expense.setPaidBy(paidBy);
        expense.setCreatedBy(authenticatedUser);
        expense.setTitle(request.title().trim());
        expense.setTotalAmount(totalAmount);
        expense.setCurrency(currency);
        expense.setOriginalAmount(originalAmount);
        expense.setExchangeRate(exchangeRate);
        expense.setExpenseDate(request.expenseDate());
        expense.setNotes(request.notes());
        expense.setTripItem(tripItem);

        Expense savedExpense = expenseRepository.save(expense);

        List<BigDecimal> splitAmounts = calculateEqualSplit(
                totalAmount,
                participants.size());

        List<ExpenseSplit> splits = new ArrayList<>();

        for (int i = 0; i < participants.size(); i++) {

            ExpenseSplit split = new ExpenseSplit();

            split.setExpense(savedExpense);
            split.setUser(participants.get(i));
            split.setAmount(splitAmounts.get(i));

            splits.add(split);
        }

        List<ExpenseSplit> savedSplits = expenseSplitRepository.saveAll(splits);

        return toResponse(
                savedExpense,
                savedSplits);
    }

    /*
     * One-click logging from the itinerary: the activity's estimated cost
     * becomes an expense paid by the current user and split evenly
     * between everyone on the trip.
     */
    @Transactional
    public ExpenseResponse logTripItemExpense(
            Long tripId,
            Long itemId,
            String authenticatedEmail) {

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        requireTripMembership(
                tripId,
                authenticatedUser.getId());

        TripItem item = tripItemRepository
                .findByIdAndTripId(itemId, tripId)
                .orElseThrow(() -> new TripItemNotFoundException(tripId, itemId));

        requireTripNotEnded(item.getTrip());

        if (item.getEstimatedCost() == null
                || item.getEstimatedCost().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidExpenseException(
                    "Add an estimated cost to this activity before logging it.");
        }

        List<Long> memberIds = tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(tripId)
                .stream()
                .map(member -> member.getUser().getId())
                .toList();

        CreateExpenseRequest request = new CreateExpenseRequest(
                item.getTitle(),
                item.getEstimatedCost(),
                authenticatedUser.getId(),
                memberIds,
                item.getItemDate(),
                item.getNotes(),
                // activity costs are estimated in AUD
                null,
                item.getId());

        return createExpense(
                tripId,
                authenticatedEmail,
                request);
    }

    public List<ExpenseResponse> getTripExpenses(
            Long tripId,
            String authenticatedEmail) {

        tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        requireTripMembership(
                tripId,
                authenticatedUser.getId());

        return expenseRepository
                .findByTripIdOrderByCreatedAtDesc(tripId)
                .stream()
                .map(expense -> {

                    List<ExpenseSplit> splits = expenseSplitRepository
                            .findByExpenseIdOrderByIdAsc(
                                    expense.getId());

                    return toResponse(
                            expense,
                            splits);
                })
                .toList();
    }

    private UserAccount getAuthenticatedUser(
            String email) {

        return userAccountRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(
                        email));
    }

    private void requireTripMembership(
            Long tripId,
            Long userId) {

        if (!tripMemberRepository
                .existsByTripIdAndUserId(
                        tripId,
                        userId)) {

            throw new TripMembershipRequiredException();
        }
    }

    private void requireTripNotEnded(
            Trip trip) {

        if (trip.hasEnded()) {
            throw new TripEndedException();
        }
    }

    private UserAccount getTripMemberUser(
            Long tripId,
            Long userId) {

        UserAccount user = userAccountRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        if (!tripMemberRepository
                .existsByTripIdAndUserId(
                        tripId,
                        userId)) {

            throw new InvalidExpenseException(
                    "User " + userId
                            + " is not a member of this trip");
        }

        return user;
    }

    private List<UserAccount> getParticipants(
            Long tripId,
            List<Long> participantUserIds) {

        Set<Long> uniqueIds = new HashSet<>(
                participantUserIds);

        if (uniqueIds.size() != participantUserIds.size()) {

            throw new InvalidExpenseException(
                    "participantUserIds must not contain duplicates");
        }

        List<UserAccount> participants = new ArrayList<>();

        for (Long userId : participantUserIds) {

            participants.add(
                    getTripMemberUser(
                            tripId,
                            userId));
        }

        return participants;
    }

    private BigDecimal normalizeAmount(
            BigDecimal amount) {

        if (amount.scale() > 2) {
            throw new InvalidExpenseException(
                    "totalAmount must have at most 2 decimal places");
        }

        return amount.setScale(
                2,
                RoundingMode.UNNECESSARY);
    }

    private BigDecimal convertToAud(
            BigDecimal originalAmount,
            BigDecimal exchangeRate) {

        BigDecimal audAmount = ExchangeRateService.toAud(
                originalAmount,
                exchangeRate);

        // e.g. 50 IDR is less than a cent, which can't be split
        if (audAmount.signum() <= 0) {
            throw new InvalidExpenseException(
                    "totalAmount is less than 1 cent once converted to AUD");
        }

        return audAmount;
    }

    // expenses saved before currencies existed were all in AUD
    private String currencyOf(
            Expense expense) {

        return expense.getCurrency() != null
                ? expense.getCurrency()
                : ExchangeRateService.BASE_CURRENCY;
    }

    private void validateExpenseDate(
            Trip trip,
            java.time.LocalDate expenseDate) {

        if (expenseDate == null) {
            return;
        }

        if (trip.getStartDate() != null
                && expenseDate.isBefore(
                        trip.getStartDate())) {

            throw new InvalidExpenseException(
                    "expenseDate cannot be before the trip start date");
        }

        if (trip.getEndDate() != null
                && expenseDate.isAfter(
                        trip.getEndDate())) {

            throw new InvalidExpenseException(
                    "expenseDate cannot be after the trip end date");
        }
    }

    private List<BigDecimal> calculateEqualSplit(
            BigDecimal totalAmount,
            int participantCount) {

        if (participantCount <= 0) {
            throw new InvalidExpenseException(
                    "At least one participant is required");
        }

        BigDecimal baseShare = totalAmount.divide(
                BigDecimal.valueOf(
                        participantCount),
                2,
                RoundingMode.DOWN);

        BigDecimal distributed = baseShare.multiply(
                BigDecimal.valueOf(
                        participantCount));

        int remainingCents = totalAmount
                .subtract(distributed)
                .movePointRight(2)
                .intValueExact();

        List<BigDecimal> shares = new ArrayList<>();

        for (int i = 0; i < participantCount; i++) {

            BigDecimal share = baseShare;

            if (i < remainingCents) {
                share = share.add(
                        new BigDecimal("0.01"));
            }

            shares.add(share);
        }

        return shares;
    }

    private ExpenseResponse toResponse(
            Expense expense,
            List<ExpenseSplit> splits) {

        List<ExpenseSplitResponse> splitResponses = splits.stream()
                .map(split -> new ExpenseSplitResponse(
                        split.getId(),
                        split.getUser().getId(),
                        split.getUser().getName(),
                        split.getUser().getEmail(),
                        split.getAmount()))
                .toList();

        return new ExpenseResponse(
                expense.getId(),
                expense.getTrip().getId(),
                expense.getTitle(),
                expense.getTotalAmount(),
                currencyOf(expense),
                expense.getOriginalAmount() != null
                        ? expense.getOriginalAmount()
                        : expense.getTotalAmount(),
                expense.getExchangeRate() != null
                        ? expense.getExchangeRate()
                        : BigDecimal.ONE,
                expense.getPaidBy().getId(),
                expense.getPaidBy().getName(),
                expense.getCreatedBy().getId(),
                expense.getCreatedBy().getName(),
                expense.getExpenseDate(),
                expense.getNotes(),
                expense.getCreatedAt(),
                splitResponses,
                expense.getTripItem() != null
                        ? expense.getTripItem().getId()
                        : null);
    }

    // An activity can only be logged once, or its cost would be counted twice.
    private TripItem getUnloggedTripItem(
            Long tripId,
            Long tripItemId) {

        if (tripItemId == null) {
            return null;
        }

        TripItem item = tripItemRepository
                .findByIdAndTripId(tripItemId, tripId)
                .orElseThrow(() -> new TripItemNotFoundException(tripId, tripItemId));

        if (expenseRepository.existsByTripItemId(tripItemId)) {
            throw new InvalidExpenseException(
                    "This activity has already been logged as an expense.");
        }

        return item;
    }

    // update and delete operations
    @Transactional
    public ExpenseResponse updateExpense(
            Long expenseId,
            String authenticatedEmail,
            UpdateExpenseRequest request) {

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        Expense expense = expenseRepository
                .findById(expenseId)
                .orElseThrow(() -> new ExpenseNotFoundException(expenseId));

        Trip trip = expense.getTrip();

        requireExpenseModificationPermission(
                expense,
                authenticatedUser);

        requireTripNotEnded(trip);

        validateExpenseDate(
                trip,
                request.expenseDate());

        BigDecimal originalAmount = normalizeAmount(request.totalAmount());

        String currency = ExchangeRateService.normalizeCurrency(request.currency());

        UserAccount paidBy = getTripMemberUser(
                trip.getId(),
                request.paidByUserId());

        List<UserAccount> participants = getParticipants(
                trip.getId(),
                request.participantUserIds());

        // keep the rate it was saved with unless the currency or date changed,
        // otherwise editing a title would quietly shift everyone's balances
        boolean sameRateApplies = expense.getExchangeRate() != null
                && currency.equals(currencyOf(expense))
                && Objects.equals(request.expenseDate(), expense.getExpenseDate());

        BigDecimal exchangeRate = sameRateApplies
                ? expense.getExchangeRate()
                : exchangeRateService.getRateToAud(
                        currency,
                        request.expenseDate());

        BigDecimal totalAmount = convertToAud(
                originalAmount,
                exchangeRate);

        expense.setTitle(request.title().trim());
        expense.setTotalAmount(totalAmount);
        expense.setCurrency(currency);
        expense.setOriginalAmount(originalAmount);
        expense.setExchangeRate(exchangeRate);
        expense.setPaidBy(paidBy);
        expense.setExpenseDate(request.expenseDate());
        expense.setNotes(request.notes());

        Expense savedExpense = expenseRepository.save(expense);

        /*
         * Rebuild the splits because the amount or
         * participants may have changed.
         */
        expenseSplitRepository
                .deleteByExpenseId(expenseId);

        expenseSplitRepository.flush();

        List<BigDecimal> splitAmounts = calculateEqualSplit(
                totalAmount,
                participants.size());

        List<ExpenseSplit> newSplits = new ArrayList<>();

        for (int i = 0; i < participants.size(); i++) {

            ExpenseSplit split = new ExpenseSplit();

            split.setExpense(savedExpense);
            split.setUser(participants.get(i));
            split.setAmount(splitAmounts.get(i));

            newSplits.add(split);
        }

        List<ExpenseSplit> savedSplits = expenseSplitRepository
                .saveAll(newSplits);

        return toResponse(
                savedExpense,
                savedSplits);
    }

    @Transactional
    public void deleteExpense(
            Long expenseId,
            String authenticatedEmail) {

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        Expense expense = expenseRepository
                .findById(expenseId)
                .orElseThrow(() -> new ExpenseNotFoundException(expenseId));

        requireExpenseModificationPermission(
                expense,
                authenticatedUser);

        requireTripNotEnded(expense.getTrip());

        expenseSplitRepository
                .deleteByExpenseId(expenseId);

        expenseRepository.delete(expense);
    }

    private void requireExpenseModificationPermission(
            Expense expense,
            UserAccount user) {

        Long tripId = expense.getTrip().getId();

        TripMember membership = tripMemberRepository
                .findByTripIdAndUserId(
                        tripId,
                        user.getId())
                .orElseThrow(TripMembershipRequiredException::new);

        boolean isCreator = expense.getCreatedBy()
                .getId()
                .equals(user.getId());

        boolean isOwner = membership.getRole() == TripMemberRole.OWNER;

        if (!isCreator && !isOwner) {
            throw new ExpenseAccessDeniedException();
        }
    }

    public List<ExpenseBalanceResponse> getTripBalances(
            Long tripId,
            String authenticatedEmail) {

        tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        UserAccount authenticatedUser = getAuthenticatedUser(authenticatedEmail);

        requireTripMembership(
                tripId,
                authenticatedUser.getId());

        List<TripMember> members = tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(tripId);

        Map<Long, BigDecimal> totalPaid = new LinkedHashMap<>();

        Map<Long, BigDecimal> totalOwed = new LinkedHashMap<>();

        for (TripMember member : members) {
            Long userId = member.getUser().getId();

            totalPaid.put(
                    userId,
                    new BigDecimal("0.00"));

            totalOwed.put(
                    userId,
                    new BigDecimal("0.00"));
        }

        List<Expense> expenses = expenseRepository
                .findByTripIdOrderByCreatedAtDesc(tripId);

        for (Expense expense : expenses) {

            Long payerId = expense.getPaidBy().getId();

            totalPaid.merge(
                    payerId,
                    expense.getTotalAmount(),
                    BigDecimal::add);

            List<ExpenseSplit> splits = expenseSplitRepository
                    .findByExpenseIdOrderByIdAsc(
                            expense.getId());

            for (ExpenseSplit split : splits) {

                Long userId = split.getUser().getId();

                totalOwed.merge(
                        userId,
                        split.getAmount(),
                        BigDecimal::add);
            }
        }

        return members.stream()
                .map(member -> {

                    UserAccount user = member.getUser();

                    BigDecimal paid = totalPaid.getOrDefault(
                            user.getId(),
                            new BigDecimal("0.00"));

                    BigDecimal owed = totalOwed.getOrDefault(
                            user.getId(),
                            new BigDecimal("0.00"));

                    BigDecimal net = paid.subtract(owed);

                    return new ExpenseBalanceResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            paid,
                            owed,
                            net);
                })
                .toList();
    }
}