package com.example.tripplanner.exception;

public class TripItemNotFoundException extends RuntimeException {

    public TripItemNotFoundException(Long tripId, Long itemId) {
        super("Trip item not found: " + itemId + " for trip: " + tripId);
    }
}