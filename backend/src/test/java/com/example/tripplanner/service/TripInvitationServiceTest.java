package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateTripInvitationRequest;
import com.example.tripplanner.dto.TripInvitationResponse;
import com.example.tripplanner.exception.InvalidTripInvitationException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripInvitationAlreadyExistsException;
import com.example.tripplanner.exception.TripInvitationNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.*;
import com.example.tripplanner.repository.TripInvitationRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TripInvitationServiceTest {

    @Mock
    private TripInvitationRepository tripInvitationRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private TripMemberRepository tripMemberRepository;

    @Mock
    private TripMemberService tripMemberService;

    @InjectMocks
    private TripInvitationService tripInvitationService;

    @Test
    void createInvitation_withValidRequest_savesPendingInvitation() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripMember ownerMembership = new TripMember();
        ownerMembership.setTrip(trip);
        ownerMembership.setUser(owner);
        ownerMembership.setRole(TripMemberRole.OWNER);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(owner));

        when(userAccountRepository.findById(20L))
                .thenReturn(Optional.of(invitee));

        when(tripMemberRepository.findByTripIdAndUserId(1L, 10L))
                .thenReturn(Optional.of(ownerMembership));

        when(tripMemberRepository.existsByTripIdAndUserId(1L, 20L))
                .thenReturn(false);

        when(tripInvitationRepository
                .existsByTripIdAndInviteeIdAndStatus(
                        1L,
                        20L,
                        TripInvitationStatus.PENDING))
                .thenReturn(false);

        when(tripInvitationRepository.save(any(TripInvitation.class)))
                .thenAnswer(invocation -> {
                    TripInvitation invitation = invocation.getArgument(0);

                    invitation.setId(100L);
                    invitation.setCreatedAt(
                            LocalDateTime.of(
                                    2026, 9, 6, 20, 0));

                    return invitation;
                });

        TripInvitationResponse response = tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(20L));

        assertThat(response.id()).isEqualTo(100L);
        assertThat(response.tripId()).isEqualTo(1L);
        assertThat(response.tripName()).isEqualTo("Tokyo");
        assertThat(response.inviterId()).isEqualTo(10L);
        assertThat(response.inviteeId()).isEqualTo(20L);
        assertThat(response.status())
                .isEqualTo(TripInvitationStatus.PENDING);

        ArgumentCaptor<TripInvitation> captor = ArgumentCaptor.forClass(TripInvitation.class);

        verify(tripInvitationRepository)
                .save(captor.capture());

        TripInvitation saved = captor.getValue();

        assertThat(saved.getTrip()).isSameAs(trip);
        assertThat(saved.getInviter()).isSameAs(owner);
        assertThat(saved.getInvitee()).isSameAs(invitee);
        assertThat(saved.getStatus())
                .isEqualTo(TripInvitationStatus.PENDING);
    }

    @Test
    void createInvitation_whenTripDoesNotExist_throwsTripNotFound() {

        when(tripRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                999L,
                "kyle@example.com",
                new CreateTripInvitationRequest(20L)))
                .isInstanceOf(TripNotFoundException.class);

        verify(tripInvitationRepository, never()).save(any());
    }

    @Test
    void createInvitation_whenInviteeDoesNotExist_throwsUserNotFound() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(owner));

        when(userAccountRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(999L)))
                .isInstanceOf(UserNotFoundException.class);

        verify(tripInvitationRepository, never()).save(any());
    }

    @Test
    void createInvitation_whenInviterIsNotOwner_throwsException() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount inviter = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(inviter);
        membership.setRole(TripMemberRole.MEMBER);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(inviter));

        when(userAccountRepository.findById(20L))
                .thenReturn(Optional.of(invitee));

        when(tripMemberRepository.findByTripIdAndUserId(1L, 10L))
                .thenReturn(Optional.of(membership));

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(20L)))
                .isInstanceOf(InvalidTripInvitationException.class)
                .hasMessage(
                        "Only the trip owner can send invitations");

        verify(tripInvitationRepository, never()).save(any());
    }

    @Test
    void createInvitation_whenInvitingSelf_throwsException() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(owner);
        membership.setRole(TripMemberRole.OWNER);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(owner));

        when(userAccountRepository.findById(10L))
                .thenReturn(Optional.of(owner));

        when(tripMemberRepository.findByTripIdAndUserId(1L, 10L))
                .thenReturn(Optional.of(membership));

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(10L)))
                .isInstanceOf(InvalidTripInvitationException.class)
                .hasMessage("You cannot invite yourself");
    }

    @Test
    void createInvitation_whenUserAlreadyMember_throwsException() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(owner);
        membership.setRole(TripMemberRole.OWNER);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(owner));

        when(userAccountRepository.findById(20L))
                .thenReturn(Optional.of(invitee));

        when(tripMemberRepository.findByTripIdAndUserId(1L, 10L))
                .thenReturn(Optional.of(membership));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 20L))
                .thenReturn(true);

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(20L)))
                .isInstanceOf(InvalidTripInvitationException.class)
                .hasMessage(
                        "User is already a member of this trip");
    }

    @Test
    void createInvitation_whenPendingInviteExists_throwsConflict() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripMember membership = new TripMember();
        membership.setTrip(trip);
        membership.setUser(owner);
        membership.setRole(TripMemberRole.OWNER);

        when(tripRepository.findById(1L))
                .thenReturn(Optional.of(trip));

        when(userAccountRepository.findByEmailIgnoreCase(
                "kyle@example.com"))
                .thenReturn(Optional.of(owner));

        when(userAccountRepository.findById(20L))
                .thenReturn(Optional.of(invitee));

        when(tripMemberRepository.findByTripIdAndUserId(1L, 10L))
                .thenReturn(Optional.of(membership));

        when(tripMemberRepository
                .existsByTripIdAndUserId(1L, 20L))
                .thenReturn(false);

        when(tripInvitationRepository
                .existsByTripIdAndInviteeIdAndStatus(
                        1L,
                        20L,
                        TripInvitationStatus.PENDING))
                .thenReturn(true);

        assertThatThrownBy(() -> tripInvitationService.createInvitation(
                1L,
                "kyle@example.com",
                new CreateTripInvitationRequest(20L)))
                .isInstanceOf(
                        TripInvitationAlreadyExistsException.class)
                .hasMessage(
                        "This user already has a pending invitation to this trip");

        verify(tripInvitationRepository, never()).save(any());
    }

    @Test
    void getMyInvitations_returnsInviteesInvitations() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripInvitation invitation = createInvitation(
                100L,
                trip,
                owner,
                invitee,
                TripInvitationStatus.PENDING);

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByInviteeIdOrderByCreatedAtDesc(20L))
                .thenReturn(List.of(invitation));

        List<TripInvitationResponse> result = tripInvitationService.getMyInvitations(
                "mia@example.com");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).id()).isEqualTo(100L);
        assertThat(result.get(0).status())
                .isEqualTo(TripInvitationStatus.PENDING);
    }

    @Test
    void acceptInvitation_whenPending_createsMembershipAndAccepts() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripInvitation invitation = createInvitation(
                100L,
                trip,
                owner,
                invitee,
                TripInvitationStatus.PENDING);

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByIdAndInviteeId(100L, 20L))
                .thenReturn(Optional.of(invitation));

        when(tripInvitationRepository.save(invitation))
                .thenReturn(invitation);

        TripInvitationResponse response = tripInvitationService.acceptInvitation(
                100L,
                "mia@example.com");

        verify(tripMemberService).addTripMember(
                1L,
                20L,
                TripMemberRole.MEMBER);

        assertThat(response.status())
                .isEqualTo(TripInvitationStatus.ACCEPTED);

        assertThat(invitation.getRespondedAt())
                .isNotNull();
    }

    @Test
    void acceptInvitation_whenInvitationDoesNotBelongToUser_throws404() {

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByIdAndInviteeId(999L, 20L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> tripInvitationService.acceptInvitation(
                999L,
                "mia@example.com"))
                .isInstanceOf(
                        TripInvitationNotFoundException.class);

        verify(tripMemberService, never())
                .addTripMember(any(), any(), any());
    }

    @Test
    void acceptInvitation_whenAlreadyResponded_throwsException() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripInvitation invitation = createInvitation(
                100L,
                trip,
                owner,
                invitee,
                TripInvitationStatus.DECLINED);

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByIdAndInviteeId(100L, 20L))
                .thenReturn(Optional.of(invitation));

        assertThatThrownBy(() -> tripInvitationService.acceptInvitation(
                100L,
                "mia@example.com"))
                .isInstanceOf(
                        InvalidTripInvitationException.class);

        verify(tripMemberService, never())
                .addTripMember(any(), any(), any());
    }

    @Test
    void acceptInvitation_whenTripHasEnded_throwsTripEnded() {

        Trip trip = createTrip(1L, "Tokyo");
        trip.setStartDate(LocalDate.now().minusDays(5));
        trip.setEndDate(LocalDate.now().minusDays(1));

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripInvitation invitation = createInvitation(
                100L,
                trip,
                owner,
                invitee,
                TripInvitationStatus.PENDING);

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByIdAndInviteeId(100L, 20L))
                .thenReturn(Optional.of(invitation));

        assertThatThrownBy(() -> tripInvitationService.acceptInvitation(
                100L,
                "mia@example.com"))
                .isInstanceOf(TripEndedException.class);

        verify(tripMemberService, never())
                .addTripMember(any(), any(), any());
    }

    @Test
    void declineInvitation_whenPending_marksDeclined() {

        Trip trip = createTrip(1L, "Tokyo");

        UserAccount owner = createUser(10L, "Kyle", "kyle@example.com");

        UserAccount invitee = createUser(20L, "Mia", "mia@example.com");

        TripInvitation invitation = createInvitation(
                100L,
                trip,
                owner,
                invitee,
                TripInvitationStatus.PENDING);

        when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(invitee));

        when(tripInvitationRepository
                .findByIdAndInviteeId(100L, 20L))
                .thenReturn(Optional.of(invitation));

        when(tripInvitationRepository.save(invitation))
                .thenReturn(invitation);

        TripInvitationResponse response = tripInvitationService.declineInvitation(
                100L,
                "mia@example.com");

        assertThat(response.status())
                .isEqualTo(TripInvitationStatus.DECLINED);

        assertThat(invitation.getRespondedAt())
                .isNotNull();

        verifyNoInteractions(tripMemberService);
    }

    private Trip createTrip(Long id, String name) {
        Trip trip = new Trip();
        trip.setId(id);
        trip.setName(name);
        trip.setDestination("Tokyo");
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
        return user;
    }

    private TripInvitation createInvitation(
            Long id,
            Trip trip,
            UserAccount inviter,
            UserAccount invitee,
            TripInvitationStatus status) {
        TripInvitation invitation = new TripInvitation();
        invitation.setId(id);
        invitation.setTrip(trip);
        invitation.setInviter(inviter);
        invitation.setInvitee(invitee);
        invitation.setStatus(status);
        invitation.setCreatedAt(
                LocalDateTime.of(2026, 9, 6, 20, 0));

        return invitation;
    }
}