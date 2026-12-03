package com.example.tripplanner.exception;

public class TripEndedException extends RuntimeException {

    public TripEndedException() {
        super("This trip has ended and is now read-only");
    }
}
