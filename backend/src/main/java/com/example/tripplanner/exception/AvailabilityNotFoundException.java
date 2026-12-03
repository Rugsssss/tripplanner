package com.example.tripplanner.exception;

public class AvailabilityNotFoundException extends RuntimeException {

    public AvailabilityNotFoundException(Long availabilityId) {
        super("Availability not found: " + availabilityId);
    }
}