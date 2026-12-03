package com.example.tripplanner.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class TripMemberNotFoundException extends RuntimeException {

    public TripMemberNotFoundException(Long tripId, Long userId) {
        super("User " + userId + " is not a member of trip " + tripId);
    }
}
