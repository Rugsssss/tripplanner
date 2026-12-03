package com.example.tripplanner.exception;

public class AvailabilityAccessDeniedException extends RuntimeException {

    public AvailabilityAccessDeniedException() {
        super("You can only modify your own availability");
    }
}