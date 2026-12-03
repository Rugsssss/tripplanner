package com.example.tripplanner.repository;

import com.example.tripplanner.model.TripInvitation;
import com.example.tripplanner.model.TripInvitationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TripInvitationRepository
        extends JpaRepository<TripInvitation, Long> {

    List<TripInvitation> findByInviteeIdOrderByCreatedAtDesc(Long inviteeId);

    List<TripInvitation> findByTripId(Long tripId);

    boolean existsByTripIdAndInviteeIdAndStatus(
            Long tripId,
            Long inviteeId,
            TripInvitationStatus status);

    Optional<TripInvitation> findByIdAndInviteeId(
            Long invitationId,
            Long inviteeId);

    void deleteByInviterIdOrInviteeId(
            Long inviterId,
            Long inviteeId);
}
