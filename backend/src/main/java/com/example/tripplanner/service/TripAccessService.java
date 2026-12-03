package com.example.tripplanner.service;

import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.stereotype.Service;

@Service
public class TripAccessService {

    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final UserAccountRepository userAccountRepository;

    public TripAccessService(
            TripRepository tripRepository,
            TripMemberRepository tripMemberRepository,
            UserAccountRepository userAccountRepository) {
        this.tripRepository = tripRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.userAccountRepository = userAccountRepository;
    }

    public Trip requireTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));
    }

    public UserAccount requireUser(String email) {
        return userAccountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(email));
    }

    public Trip requireCanView(Long tripId, String email) {
        Trip trip = requireTrip(tripId);

        if (TripVisibility.orDefault(trip.getVisibility()) == TripVisibility.PUBLIC) {
            return trip;
        }

        UserAccount user = requireUser(email);
        if (!tripMemberRepository.existsByTripIdAndUserId(tripId, user.getId())) {
            throw new TripMemberAccessDeniedException("You do not have access to this private trip");
        }

        return trip;
    }

    public TripMember requireMember(Long tripId, String email) {
        requireTrip(tripId);
        UserAccount user = requireUser(email);

        return tripMemberRepository.findByTripIdAndUserId(tripId, user.getId())
                .orElseThrow(() -> new TripMemberAccessDeniedException(
                        "You must be a member of this trip"));
    }

    public TripMember requireOwner(Long tripId, String email) {
        TripMember membership = requireMember(tripId, email);

        if (membership.getRole() != TripMemberRole.OWNER) {
            throw new TripMemberAccessDeniedException("Only the trip owner can do this");
        }

        return membership;
    }
}
