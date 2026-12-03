package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripMemberResponse;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.exception.TripMemberAlreadyExistsException;
import com.example.tripplanner.exception.TripMemberNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TripMemberService {

    private final TripMemberRepository tripMemberRepository;
    private final TripRepository tripRepository;
    private final UserAccountRepository userAccountRepository;

    public TripMemberService(
            TripMemberRepository tripMemberRepository,
            TripRepository tripRepository,
            UserAccountRepository userAccountRepository) {
        this.tripMemberRepository = tripMemberRepository;
        this.tripRepository = tripRepository;
        this.userAccountRepository = userAccountRepository;
    }

    public List<TripMemberResponse> getTripMembers(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        return tripMemberRepository
                .findByTripIdOrderByJoinedAtAsc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public TripMemberResponse addTripMember(
            Long tripId,
            Long userId,
            TripMemberRole role) {

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        UserAccount user = userAccountRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        if (tripMemberRepository.existsByTripIdAndUserId(tripId, userId)) {
            throw new TripMemberAlreadyExistsException(tripId, userId);
        }

        TripMember member = new TripMember();
        member.setTrip(trip);
        member.setUser(user);
        member.setRole(role);

        TripMember saved = tripMemberRepository.save(member);
        return toResponse(saved);
    }

    public TripMemberResponse addTripOwner(
            Long tripId,
            String ownerEmail) {

        UserAccount owner = userAccountRepository
                .findByEmailIgnoreCase(ownerEmail)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(ownerEmail));

        return addTripMember(tripId, owner.getId(), TripMemberRole.OWNER);
    }

    @Transactional
    public void removeTripMember(
            Long tripId,
            Long targetUserId,
            String authenticatedEmail) {

        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        UserAccount authenticatedUser = userAccountRepository
                .findByEmailIgnoreCase(authenticatedEmail)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(authenticatedEmail));

        TripMember requesterMembership = tripMemberRepository
                .findByTripIdAndUserId(tripId, authenticatedUser.getId())
                .orElseThrow(() -> new TripMemberAccessDeniedException(
                        "Only the trip owner can manage members"));

        if (requesterMembership.getRole() != TripMemberRole.OWNER) {
            throw new TripMemberAccessDeniedException(
                    "Only the trip owner can remove members");
        }

        if (requesterMembership.getTrip().hasEnded()) {
            throw new TripEndedException();
        }

        TripMember targetMembership = tripMemberRepository
                .findByTripIdAndUserId(tripId, targetUserId)
                .orElseThrow(() -> new TripMemberNotFoundException(tripId, targetUserId));

        if (targetMembership.getRole() == TripMemberRole.OWNER) {
            throw new TripMemberAccessDeniedException(
                    "The trip owner cannot be removed from the trip");
        }

        tripMemberRepository.delete(targetMembership);
    }

    private TripMemberResponse toResponse(TripMember member) {
        return new TripMemberResponse(
                member.getId(),
                member.getTrip().getId(),
                member.getUser().getId(),
                member.getUser().getName(),
                member.getUser().getEmail(),
                member.getRole(),
                member.getJoinedAt());
    }
}
