package com.example.tripplanner.exception;

public class TripMemberAlreadyExistsException extends RuntimeException {

    public TripMemberAlreadyExistsException(Long tripId, Long userId) {
        super("User " + userId + " is already a member of trip " + tripId);
    }
}