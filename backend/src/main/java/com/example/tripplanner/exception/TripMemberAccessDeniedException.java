package com.example.tripplanner.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.FORBIDDEN)
public class TripMemberAccessDeniedException extends RuntimeException {

    public TripMemberAccessDeniedException(String message) {
        super(message);
    }
}
