package com.example.tripplanner.exception;

public class TripAnnouncementNotFoundException extends RuntimeException {

    public TripAnnouncementNotFoundException(Long tripId, Long announcementId) {
        super("Trip announcement not found: " + announcementId + " for trip: " + tripId);
    }
}
