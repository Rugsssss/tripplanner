package com.example.tripplanner.dto;

import com.example.tripplanner.model.TripInvitationStatus;

import java.time.LocalDateTime;

public record TripInvitationResponse(
        Long id,
        Long tripId,
        String tripName,
        Long inviterId,
        String inviterName,
        Long inviteeId,
        String inviteeName,
        String inviteeEmail,
        TripInvitationStatus status,
        LocalDateTime createdAt,
        LocalDateTime respondedAt) {
}