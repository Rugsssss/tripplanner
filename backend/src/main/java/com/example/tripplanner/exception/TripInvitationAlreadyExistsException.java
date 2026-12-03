package com.example.tripplanner.exception;

public class TripInvitationAlreadyExistsException extends RuntimeException {

    // The frontend shows this message as is, so it mustn't include internal ids.
    public TripInvitationAlreadyExistsException() {
        super("This user already has a pending invitation to this trip");
    }
}