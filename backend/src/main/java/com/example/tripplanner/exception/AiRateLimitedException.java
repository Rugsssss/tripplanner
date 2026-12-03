package com.example.tripplanner.exception;

/** A user has made too many AI planner requests; see AiRateLimiter. */
public class AiRateLimitedException extends RuntimeException {

    public AiRateLimitedException(String message) {
        super(message);
    }
}
