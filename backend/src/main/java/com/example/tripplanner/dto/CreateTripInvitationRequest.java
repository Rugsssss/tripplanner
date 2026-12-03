package com.example.tripplanner.dto;

import jakarta.validation.constraints.NotNull;

public record CreateTripInvitationRequest(
        @NotNull(message = "inviteeUserId is required") Long inviteeUserId) {
}