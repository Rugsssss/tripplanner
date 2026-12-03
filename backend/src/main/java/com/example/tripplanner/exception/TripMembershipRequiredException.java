package com.example.tripplanner.exception;

public class TripMembershipRequiredException extends RuntimeException {

    // Used for availability and expenses, so the message doesn't name either.
    public TripMembershipRequiredException() {
        super("You must be a member of this trip");
    }
}