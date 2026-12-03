package com.example.tripplanner.exception;

public class TripInvitationNotFoundException extends RuntimeException {

    public TripInvitationNotFoundException(Long invitationId) {
        super("Trip invitation not found: " + invitationId);
    }
}
