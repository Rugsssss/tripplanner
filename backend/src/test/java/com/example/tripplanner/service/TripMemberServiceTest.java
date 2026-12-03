package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripMemberResponse;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripMemberAlreadyExistsException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.UserAccount;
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
class TripMemberServiceTest {

        @Mock
        private TripMemberRepository tripMemberRepository;

        @Mock
        private TripRepository tripRepository;

        @Mock
        private UserAccountRepository userAccountRepository;

        @InjectMocks
        private TripMemberService tripMemberService;

        @Test
        void getTripMembers_whenTripExists_returnsMembers() {

                Long tripId = 1L;

                Trip trip = new Trip();
                trip.setId(tripId);

                UserAccount user = new UserAccount();
                user.setId(10L);
                user.setName("Kyle");
                user.setEmail("kyle@example.com");

                TripMember member = new TripMember();
                member.setId(100L);
                member.setTrip(trip);
                member.setUser(user);
                member.setRole(TripMemberRole.OWNER);
                member.setJoinedAt(
                                LocalDateTime.of(2026, 9, 6, 12, 0));

                when(tripRepository.existsById(tripId))
                                .thenReturn(true);

                when(tripMemberRepository
                                .findByTripIdOrderByJoinedAtAsc(tripId))
                                .thenReturn(List.of(member));

                List<TripMemberResponse> result = tripMemberService.getTripMembers(tripId);

                assertThat(result).hasSize(1);

                TripMemberResponse response = result.get(0);

                assertThat(response.id()).isEqualTo(100L);
                assertThat(response.tripId()).isEqualTo(1L);
                assertThat(response.userId()).isEqualTo(10L);
                assertThat(response.userName()).isEqualTo("Kyle");
                assertThat(response.userEmail())
                                .isEqualTo("kyle@example.com");
                assertThat(response.role())
                                .isEqualTo(TripMemberRole.OWNER);

                verify(tripRepository).existsById(tripId);
                verify(tripMemberRepository)
                                .findByTripIdOrderByJoinedAtAsc(tripId);
        }

        @Test
        void getTripMembers_whenTripDoesNotExist_throwsTripNotFound() {

                Long tripId = 999L;

                when(tripRepository.existsById(tripId))
                                .thenReturn(false);

                assertThatThrownBy(() -> tripMemberService.getTripMembers(tripId))
                                .isInstanceOf(TripNotFoundException.class);

                verify(tripMemberRepository, never())
                                .findByTripIdOrderByJoinedAtAsc(any());
        }

        @Test
        void addTripMember_withValidData_savesAndReturnsMember() {

                Long tripId = 1L;
                Long userId = 10L;

                Trip trip = new Trip();
                trip.setId(tripId);

                UserAccount user = new UserAccount();
                user.setId(userId);
                user.setName("Kyle");
                user.setEmail("kyle@example.com");

                when(tripRepository.findById(tripId))
                                .thenReturn(Optional.of(trip));

                when(userAccountRepository.findById(userId))
                                .thenReturn(Optional.of(user));

                when(tripMemberRepository
                                .existsByTripIdAndUserId(tripId, userId))
                                .thenReturn(false);

                when(tripMemberRepository.save(any(TripMember.class)))
                                .thenAnswer(invocation -> {
                                        TripMember member = invocation.getArgument(0);
                                        member.setId(100L);
                                        member.setJoinedAt(
                                                        LocalDateTime.of(
                                                                        2026, 9, 6, 12, 0));
                                        return member;
                                });

                TripMemberResponse response = tripMemberService.addTripMember(
                                tripId,
                                userId,
                                TripMemberRole.MEMBER);

                assertThat(response.id()).isEqualTo(100L);
                assertThat(response.tripId()).isEqualTo(tripId);
                assertThat(response.userId()).isEqualTo(userId);
                assertThat(response.userName()).isEqualTo("Kyle");
                assertThat(response.userEmail())
                                .isEqualTo("kyle@example.com");
                assertThat(response.role())
                                .isEqualTo(TripMemberRole.MEMBER);

                ArgumentCaptor<TripMember> captor = ArgumentCaptor.forClass(TripMember.class);

                verify(tripMemberRepository).save(captor.capture());

                TripMember savedMember = captor.getValue();

                assertThat(savedMember.getTrip()).isSameAs(trip);
                assertThat(savedMember.getUser()).isSameAs(user);
                assertThat(savedMember.getRole())
                                .isEqualTo(TripMemberRole.MEMBER);
        }

        @Test
        void addTripMember_whenTripDoesNotExist_throwsTripNotFound() {

                Long tripId = 999L;
                Long userId = 10L;

                when(tripRepository.findById(tripId))
                                .thenReturn(Optional.empty());

                assertThatThrownBy(() -> tripMemberService.addTripMember(
                                tripId,
                                userId,
                                TripMemberRole.MEMBER))
                                .isInstanceOf(TripNotFoundException.class);

                verify(userAccountRepository, never()).findById(any());
                verify(tripMemberRepository, never()).save(any());
        }

        @Test
        void addTripMember_whenUserDoesNotExist_throwsUserNotFound() {

                Long tripId = 1L;
                Long userId = 999L;

                Trip trip = new Trip();
                trip.setId(tripId);

                when(tripRepository.findById(tripId))
                                .thenReturn(Optional.of(trip));

                when(userAccountRepository.findById(userId))
                                .thenReturn(Optional.empty());

                assertThatThrownBy(() -> tripMemberService.addTripMember(
                                tripId,
                                userId,
                                TripMemberRole.MEMBER))
                                .isInstanceOf(UserNotFoundException.class);

                verify(tripMemberRepository, never()).save(any());
        }

        @Test
        void addTripMember_whenMembershipAlreadyExists_throwsConflict() {

                Long tripId = 1L;
                Long userId = 10L;

                Trip trip = new Trip();
                trip.setId(tripId);

                UserAccount user = new UserAccount();
                user.setId(userId);

                when(tripRepository.findById(tripId))
                                .thenReturn(Optional.of(trip));

                when(userAccountRepository.findById(userId))
                                .thenReturn(Optional.of(user));

                when(tripMemberRepository
                                .existsByTripIdAndUserId(tripId, userId))
                                .thenReturn(true);

                assertThatThrownBy(() -> tripMemberService.addTripMember(
                                tripId,
                                userId,
                                TripMemberRole.MEMBER))
                                .isInstanceOf(
                                                TripMemberAlreadyExistsException.class);

                verify(tripMemberRepository, never()).save(any());
        }

        @Test
        void removeTripMember_whenTripHasEnded_throwsTripEnded() {

                Long tripId = 1L;

                Trip trip = new Trip();
                trip.setId(tripId);
                trip.setStartDate(LocalDate.now().minusDays(5));
                trip.setEndDate(LocalDate.now().minusDays(1));

                UserAccount owner = new UserAccount();
                owner.setId(10L);
                owner.setEmail("kyle@example.com");

                TripMember ownerMembership = new TripMember();
                ownerMembership.setTrip(trip);
                ownerMembership.setUser(owner);
                ownerMembership.setRole(TripMemberRole.OWNER);

                when(tripRepository.existsById(tripId))
                                .thenReturn(true);

                when(userAccountRepository
                                .findByEmailIgnoreCase("kyle@example.com"))
                                .thenReturn(Optional.of(owner));

                when(tripMemberRepository
                                .findByTripIdAndUserId(tripId, 10L))
                                .thenReturn(Optional.of(ownerMembership));

                assertThatThrownBy(() -> tripMemberService.removeTripMember(
                                tripId,
                                20L,
                                "kyle@example.com"))
                                .isInstanceOf(TripEndedException.class);

                verify(tripMemberRepository, never()).delete(any());
        }

        @Test
        void addTripOwner_whenUserExists_createsOwnerMembership() {

                Long tripId = 1L;

                UserAccount owner = new UserAccount();
                owner.setId(10L);
                owner.setName("Kyle");
                owner.setEmail("kyle@example.com");

                Trip trip = new Trip();
                trip.setId(tripId);

                when(userAccountRepository
                                .findByEmailIgnoreCase("kyle@example.com"))
                                .thenReturn(Optional.of(owner));

                when(tripRepository.findById(tripId))
                                .thenReturn(Optional.of(trip));

                when(userAccountRepository.findById(10L))
                                .thenReturn(Optional.of(owner));

                when(tripMemberRepository
                                .existsByTripIdAndUserId(tripId, 10L))
                                .thenReturn(false);

                when(tripMemberRepository.save(any(TripMember.class)))
                                .thenAnswer(invocation -> {
                                        TripMember member = invocation.getArgument(0);
                                        member.setId(100L);
                                        member.setJoinedAt(LocalDateTime.now());
                                        return member;
                                });

                TripMemberResponse response = tripMemberService.addTripOwner(
                                tripId,
                                "kyle@example.com");

                assertThat(response.role())
                                .isEqualTo(TripMemberRole.OWNER);

                verify(tripMemberRepository)
                                .save(any(TripMember.class));
        }
}