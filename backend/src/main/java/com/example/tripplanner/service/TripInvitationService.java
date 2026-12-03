package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateTripInvitationRequest;
import com.example.tripplanner.dto.TripInvitationResponse;
import com.example.tripplanner.exception.InvalidTripInvitationException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripInvitationAlreadyExistsException;
import com.example.tripplanner.exception.TripInvitationNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripInvitation;
import com.example.tripplanner.model.TripInvitationStatus;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripInvitationRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TripInvitationService {

    private final TripInvitationRepository tripInvitationRepository;
    private final TripRepository tripRepository;
    private final UserAccountRepository userAccountRepository;
    private final TripMemberRepository tripMemberRepository;
    private final TripMemberService tripMemberService;

    public TripInvitationService(
            TripInvitationRepository tripInvitationRepository,
            TripRepository tripRepository,
            UserAccountRepository userAccountRepository,
            TripMemberRepository tripMemberRepository,
            TripMemberService tripMemberService) {
        this.tripInvitationRepository = tripInvitationRepository;
        this.tripRepository = tripRepository;
        this.userAccountRepository = userAccountRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.tripMemberService = tripMemberService;
    }

    public TripInvitationResponse createInvitation(
            Long tripId,
            String inviterEmail,
            CreateTripInvitationRequest request) {

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        UserAccount inviter = userAccountRepository
                .findByEmailIgnoreCase(inviterEmail)
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated inviter not found"));

        UserAccount invitee = userAccountRepository
                .findById(request.inviteeUserId())
                .orElseThrow(() -> new UserNotFoundException(
                        request.inviteeUserId()));

        TripMember inviterMembership = tripMemberRepository
                .findByTripIdAndUserId(
                        tripId,
                        inviter.getId())
                .orElseThrow(() -> new InvalidTripInvitationException(
                        "Only trip members can send invitations"));

        if (inviterMembership.getRole() != TripMemberRole.OWNER) {
            throw new InvalidTripInvitationException(
                    "Only the trip owner can send invitations");
        }

        if (trip.hasEnded()) {
            throw new TripEndedException();
        }

        if (inviter.getId().equals(invitee.getId())) {
            throw new InvalidTripInvitationException(
                    "You cannot invite yourself");
        }

        if (tripMemberRepository.existsByTripIdAndUserId(
                tripId,
                invitee.getId())) {
            throw new InvalidTripInvitationException(
                    "User is already a member of this trip");
        }

        if (tripInvitationRepository
                .existsByTripIdAndInviteeIdAndStatus(
                        tripId,
                        invitee.getId(),
                        TripInvitationStatus.PENDING)) {
            throw new TripInvitationAlreadyExistsException();
        }

        TripInvitation invitation = new TripInvitation();
        invitation.setTrip(trip);
        invitation.setInviter(inviter);
        invitation.setInvitee(invitee);
        invitation.setStatus(TripInvitationStatus.PENDING);

        TripInvitation saved = tripInvitationRepository.save(invitation);

        return toResponse(saved);
    }

    public List<TripInvitationResponse> getMyInvitations(
            String inviteeEmail) {

        UserAccount invitee = userAccountRepository
                .findByEmailIgnoreCase(inviteeEmail)
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated invitee not found"));

        return tripInvitationRepository
                .findByInviteeIdOrderByCreatedAtDesc(
                        invitee.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TripInvitationResponse acceptInvitation(
            Long invitationId,
            String inviteeEmail) {

        UserAccount invitee = userAccountRepository
                .findByEmailIgnoreCase(inviteeEmail)
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated invitee not found"));

        TripInvitation invitation = tripInvitationRepository
                .findByIdAndInviteeId(
                        invitationId,
                        invitee.getId())
                .orElseThrow(() -> new TripInvitationNotFoundException(
                        invitationId));

        if (invitation.getStatus() != TripInvitationStatus.PENDING) {
            throw new InvalidTripInvitationException(
                    "Invitation has already been responded to");
        }

        if (invitation.getTrip().hasEnded()) {
            throw new TripEndedException();
        }

        tripMemberService.addTripMember(
                invitation.getTrip().getId(),
                invitee.getId(),
                TripMemberRole.MEMBER);

        invitation.setStatus(
                TripInvitationStatus.ACCEPTED);
        invitation.setRespondedAt(LocalDateTime.now());

        TripInvitation updated = tripInvitationRepository.save(invitation);

        return toResponse(updated);
    }

    public TripInvitationResponse declineInvitation(
            Long invitationId,
            String inviteeEmail) {

        UserAccount invitee = userAccountRepository
                .findByEmailIgnoreCase(inviteeEmail)
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated invitee not found"));

        TripInvitation invitation = tripInvitationRepository
                .findByIdAndInviteeId(
                        invitationId,
                        invitee.getId())
                .orElseThrow(() -> new TripInvitationNotFoundException(
                        invitationId));

        if (invitation.getStatus() != TripInvitationStatus.PENDING) {
            throw new InvalidTripInvitationException(
                    "Invitation has already been responded to");
        }

        invitation.setStatus(
                TripInvitationStatus.DECLINED);
        invitation.setRespondedAt(LocalDateTime.now());

        TripInvitation updated = tripInvitationRepository.save(invitation);

        return toResponse(updated);
    }

    private TripInvitationResponse toResponse(
            TripInvitation invitation) {

        return new TripInvitationResponse(
                invitation.getId(),
                invitation.getTrip().getId(),
                invitation.getTrip().getName(),
                invitation.getInviter().getId(),
                invitation.getInviter().getName(),
                invitation.getInvitee().getId(),
                invitation.getInvitee().getName(),
                invitation.getInvitee().getEmail(),
                invitation.getStatus(),
                invitation.getCreatedAt(),
                invitation.getRespondedAt());
    }
}