package com.example.tripplanner.service;

import com.example.tripplanner.dto.AdminTripTemplateRequest;
import com.example.tripplanner.dto.CopyTripRequest;
import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.dto.UpdateTripRequest;
import com.example.tripplanner.exception.ActivitiesOutsideTripDatesException;
import com.example.tripplanner.exception.InvalidTripDatesException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.model.Expense;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.AvailabilityRepository;
import com.example.tripplanner.repository.ExpenseRepository;
import com.example.tripplanner.repository.ExpenseSplitRepository;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripInvitationRepository;
import com.example.tripplanner.repository.TripItemRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final TripAnnouncementRepository tripAnnouncementRepository;
    private final UserAccountRepository userAccountRepository;
    private final TripItemRepository tripItemRepository;
    private final TripInvitationRepository tripInvitationRepository;
    private final AvailabilityRepository availabilityRepository;
    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository expenseSplitRepository;
    private final TripAccessService tripAccessService;

    public TripService(
            TripRepository tripRepository,
            TripMemberRepository tripMemberRepository,
            TripAnnouncementRepository tripAnnouncementRepository,
            UserAccountRepository userAccountRepository,
            TripItemRepository tripItemRepository,
            TripInvitationRepository tripInvitationRepository,
            AvailabilityRepository availabilityRepository,
            ExpenseRepository expenseRepository,
            ExpenseSplitRepository expenseSplitRepository,
            TripAccessService tripAccessService) {
        this.tripRepository = tripRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.tripAnnouncementRepository = tripAnnouncementRepository;
        this.userAccountRepository = userAccountRepository;
        this.tripItemRepository = tripItemRepository;
        this.tripInvitationRepository = tripInvitationRepository;
        this.availabilityRepository = availabilityRepository;
        this.expenseRepository = expenseRepository;
        this.expenseSplitRepository = expenseSplitRepository;
        this.tripAccessService = tripAccessService;
    }

    public List<Trip> getAllTrips() {
        return tripRepository.findAll();
    }

    public Optional<Trip> getTripById(Long id) {
        return tripRepository.findById(id);
    }

    public List<TripResponse> getTripsForUser(String email) {
        UserAccount user = tripAccessService.requireUser(email);

        return tripMemberRepository.findByUserIdOrderByJoinedAtDesc(user.getId())
                .stream()
                .filter(member -> !Boolean.TRUE.equals(member.getTrip().getTemplate()))
                .map(member -> TripResponse.from(member.getTrip(), member.getRole()))
                .toList();
    }

    public List<TripResponse> getPublicTrips() {
        return tripRepository
                .findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(TripVisibility.PUBLIC)
                .stream()
                .map(TripResponse::from)
                .toList();
    }

    public TripResponse getTripForViewer(Long tripId, String email) {
        Trip trip = tripAccessService.requireCanView(tripId, email);
        TripMemberRole viewerRole = null;

        if (email != null) {
            viewerRole = userAccountRepository.findByEmailIgnoreCase(email)
                    .flatMap(user -> tripMemberRepository.findByTripIdAndUserId(tripId, user.getId()))
                    .map(TripMember::getRole)
                    .orElse(null);
        }

        return TripResponse.from(trip, viewerRole);
    }

    public TripResponse createTrip(CreateTripRequest request) {
        if (request.startDate() != null
                && request.endDate() != null
                && request.endDate().isBefore(request.startDate())) {
            throw new InvalidTripDatesException("endDate must not be before startDate");
        }

        Trip trip = new Trip();
        trip.setName(request.name().trim());
        trip.setDestination(request.destination().trim());
        trip.setStartDate(request.startDate());
        trip.setEndDate(request.endDate());
        trip.setDescription(request.description());
        trip.setCoverImageUrl(request.coverImageUrl());
        trip.setVisibility(TripVisibility.orDefault(request.visibility()));
        trip.setFeatured(false);
        trip.setCopyCount(0);
        trip.setTemplate(false);
        trip.setPublished(true);

        Trip saved = tripRepository.save(trip);
        return TripResponse.from(saved);
    }

    @Transactional
    public TripResponse updateVisibility(
            Long tripId,
            String ownerEmail,
            TripVisibility visibility) {
        tripAccessService.requireOwner(tripId, ownerEmail);
        Trip trip = tripAccessService.requireTrip(tripId);
        trip.setVisibility(TripVisibility.orDefault(visibility));
        return TripResponse.from(tripRepository.save(trip), TripMemberRole.OWNER);
    }

    @Transactional
    public TripResponse updateTrip(
            Long tripId,
            String ownerEmail,
            UpdateTripRequest request) {
        validateDates(request.startDate(), request.endDate());
        tripAccessService.requireOwner(tripId, ownerEmail);
        Trip trip = tripAccessService.requireTrip(tripId);

        if (trip.hasEnded()) {
            throw new TripEndedException();
        }

        moveItemsWithTrip(trip, request.startDate(), request.endDate());

        trip.setName(request.name().trim());
        trip.setDestination(request.destination().trim());
        trip.setStartDate(request.startDate());
        trip.setEndDate(request.endDate());
        trip.setVisibility(TripVisibility.orDefault(request.visibility()));

        return TripResponse.from(tripRepository.save(trip), TripMemberRole.OWNER);
    }

    @Transactional
    public TripResponse copyPublicTrip(
            Long sourceTripId,
            String ownerEmail,
            CopyTripRequest request) {
        Trip source = tripAccessService.requireTrip(sourceTripId);

        if (TripVisibility.orDefault(source.getVisibility()) != TripVisibility.PUBLIC) {
            throw new TripMemberAccessDeniedException("Only public trips can be copied");
        }

        UserAccount owner = tripAccessService.requireUser(ownerEmail);

        Trip copy = new Trip();
        copy.setName(request.name().trim());
        copy.setDestination(source.getDestination());
        copy.setDescription(source.getDescription());
        copy.setCoverImageUrl(source.getCoverImageUrl());
        copy.setStartDate(request.startDate());
        copy.setVisibility(TripVisibility.PRIVATE);
        copy.setFeatured(false);
        copy.setCopyCount(0);
        copy.setTemplate(false);
        copy.setPublished(true);

        if (source.getStartDate() != null && source.getEndDate() != null) {
            long tripLength = ChronoUnit.DAYS.between(source.getStartDate(), source.getEndDate());
            copy.setEndDate(request.startDate().plusDays(tripLength));
        } else {
            copy.setEndDate(request.startDate());
        }

        Trip savedCopy = tripRepository.save(copy);

        TripMember ownerMembership = new TripMember();
        ownerMembership.setTrip(savedCopy);
        ownerMembership.setUser(owner);
        ownerMembership.setRole(TripMemberRole.OWNER);
        tripMemberRepository.save(ownerMembership);

        List<TripItem> copiedItems = tripItemRepository
                .findByTripIdOrderByItemDateAscItemTimeAsc(sourceTripId)
                .stream()
                .map(item -> copyItem(item, source, savedCopy, request))
                .toList();

        tripItemRepository.saveAll(copiedItems);

        int currentCopyCount = source.getCopyCount() == null ? 0 : source.getCopyCount();
        source.setCopyCount(currentCopyCount + 1);
        tripRepository.save(source);

        return TripResponse.from(savedCopy, TripMemberRole.OWNER);
    }

    public List<TripResponse> getAdminTemplates() {
        return tripRepository.findAll()
                .stream()
                .filter(trip -> Boolean.TRUE.equals(trip.getTemplate()))
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null && b.getCreatedAt() == null) return 0;
                    if (a.getCreatedAt() == null) return 1;
                    if (b.getCreatedAt() == null) return -1;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .map(TripResponse::from)
                .toList();
    }

    @Transactional
    public TripResponse createAdminTemplate(
            AdminTripTemplateRequest request,
            String adminEmail) {
        validateDates(request.startDate(), request.endDate());

        UserAccount admin = tripAccessService.requireUser(adminEmail);

        Trip trip = new Trip();
        applyTemplateRequest(trip, request);
        trip.setTemplate(true);
        trip.setCopyCount(0);

        Trip saved = tripRepository.save(trip);

        TripMember ownerMembership = new TripMember();
        ownerMembership.setTrip(saved);
        ownerMembership.setUser(admin);
        ownerMembership.setRole(TripMemberRole.OWNER);
        tripMemberRepository.save(ownerMembership);

        return TripResponse.from(saved, TripMemberRole.OWNER);
    }

    @Transactional
    public TripResponse updateAdminTemplate(
            Long tripId,
            AdminTripTemplateRequest request) {
        validateDates(request.startDate(), request.endDate());
        Trip trip = requireTemplate(tripId);

        moveItemsWithTrip(trip, request.startDate(), request.endDate());

        applyTemplateRequest(trip, request);
        return TripResponse.from(tripRepository.save(trip), TripMemberRole.OWNER);
    }

    @Transactional
    public void deleteAdminTemplate(Long tripId) {
        Trip trip = requireTemplate(tripId);
        deleteTripData(trip);
    }

    @Transactional
    public void deleteTrip(Long tripId, String ownerEmail) {
        tripAccessService.requireOwner(tripId, ownerEmail);
        Trip trip = tripAccessService.requireTrip(tripId);
        deleteTripData(trip);
    }

    /**
     * Clears a user out of every trip before their account is deleted. Trips
     * they own are deleted with all their data. In other trips, their
     * membership, availability, invitations and expense shares are removed,
     * along with any expenses they paid for or created. Announcement authorship
     * is cleared on announcements that remain in other users' trips.
     */
    @Transactional
    public void removeUserFromAllTrips(Long userId) {
        for (TripMember ownership : tripMemberRepository.findByUserIdAndRole(userId, TripMemberRole.OWNER)) {
            deleteTripData(ownership.getTrip());
        }

        List<Expense> expenses = expenseRepository.findByPaidByIdOrCreatedById(userId, userId);
        for (Expense expense : expenses) {
            expenseSplitRepository.deleteByExpenseId(expense.getId());
        }
        expenseRepository.deleteAll(expenses);
        expenseSplitRepository.deleteByUserId(userId);

        availabilityRepository.deleteByUserId(userId);
        tripInvitationRepository.deleteByInviterIdOrInviteeId(userId, userId);
        tripMemberRepository.deleteByUserId(userId);
        tripAnnouncementRepository.clearCreatorByUserId(userId);
    }

    private void applyTemplateRequest(Trip trip, AdminTripTemplateRequest request) {
        trip.setName(request.name().trim());
        trip.setDestination(request.destination().trim());
        trip.setStartDate(request.startDate());
        trip.setEndDate(request.endDate());
        trip.setDescription(request.description());
        trip.setCoverImageUrl(request.coverImageUrl());
        trip.setPublished(request.published());
        trip.setVisibility(request.published() ? TripVisibility.PUBLIC : TripVisibility.PRIVATE);
        trip.setFeatured(request.published() && request.featured());
    }

    private Trip requireTemplate(Long tripId) {
        Trip trip = tripAccessService.requireTrip(tripId);
        if (!Boolean.TRUE.equals(trip.getTemplate())) {
            throw new com.example.tripplanner.exception.TripNotFoundException(tripId);
        }
        return trip;
    }

    // Activities move with the start date. If the new dates would still leave some
    // outside the trip (it got shorter), refuse rather than strand them.
    private void moveItemsWithTrip(Trip trip, LocalDate newStartDate, LocalDate newEndDate) {
        LocalDate oldStartDate = trip.getStartDate();
        long shiftDays = oldStartDate != null
                ? ChronoUnit.DAYS.between(oldStartDate, newStartDate)
                : 0;

        List<TripItem> items = tripItemRepository
                .findByTripIdOrderByItemDateAscItemTimeAsc(trip.getId());

        long outside = items.stream()
                .map(TripItem::getItemDate)
                .filter(date -> date != null)
                .map(date -> date.plusDays(shiftDays))
                .filter(date -> date.isBefore(newStartDate) || date.isAfter(newEndDate))
                .count();

        if (outside > 0) {
            throw new ActivitiesOutsideTripDatesException(
                    outside + (outside == 1 ? " activity" : " activities")
                            + " would fall outside the new trip dates. "
                            + "Move or delete " + (outside == 1 ? "it" : "them")
                            + " in the itinerary first, or keep the trip longer.");
        }

        if (shiftDays != 0) {
            for (TripItem item : items) {
                if (item.getItemDate() != null) {
                    item.setItemDate(item.getItemDate().plusDays(shiftDays));
                }
            }

            tripItemRepository.saveAll(items);
        }
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new InvalidTripDatesException("endDate must not be before startDate");
        }
    }

    private void deleteTripData(Trip trip) {
        Long tripId = trip.getId();

        List<Expense> expenses = expenseRepository.findByTripIdOrderByCreatedAtDesc(tripId);
        for (Expense expense : expenses) {
            expenseSplitRepository.deleteByExpenseId(expense.getId());
        }
        expenseRepository.deleteAll(expenses);

        availabilityRepository.deleteAll(
                availabilityRepository.findByTripIdOrderByDateAscStartTimeAsc(tripId));
        tripInvitationRepository.deleteAll(tripInvitationRepository.findByTripId(tripId));
        tripAnnouncementRepository.deleteAll(
                tripAnnouncementRepository.findByTripIdOrderByCreatedAtDesc(tripId));
        tripItemRepository.deleteAll(
                tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(tripId));
        tripMemberRepository.deleteAll(
                tripMemberRepository.findByTripIdOrderByJoinedAtAsc(tripId));

        tripRepository.delete(trip);
    }

    private TripItem copyItem(
            TripItem sourceItem,
            Trip sourceTrip,
            Trip copiedTrip,
            CopyTripRequest request) {
        TripItem copy = new TripItem();
        copy.setTrip(copiedTrip);
        copy.setTitle(sourceItem.getTitle());
        copy.setItemType(sourceItem.getItemType());
        copy.setLocation(sourceItem.getLocation());
        copy.setItemTime(sourceItem.getItemTime());
        copy.setDurationMinutes(sourceItem.getDurationMinutes());
        copy.setNotes(sourceItem.getNotes());
        copy.setEstimatedCost(sourceItem.getEstimatedCost());
        copy.setBookingUrl(sourceItem.getBookingUrl());

        if (sourceItem.getItemDate() != null && sourceTrip.getStartDate() != null) {
            long offset = ChronoUnit.DAYS.between(
                    sourceTrip.getStartDate(),
                    sourceItem.getItemDate());
            copy.setItemDate(request.startDate().plusDays(offset));
        } else {
            copy.setItemDate(sourceItem.getItemDate());
        }

        return copy;
    }
}
