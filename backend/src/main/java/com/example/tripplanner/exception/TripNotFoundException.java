package com.example.tripplanner.exception;

public class TripNotFoundException extends RuntimeException {

    public TripNotFoundException(Long tripId) {
        super("Trip not found: " + tripId);
    }
}