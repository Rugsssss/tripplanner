package com.example.tripplanner.exception;

/** The AI planner can't answer right now (not configured, rate-limited, or failed). */
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message) {
        super(message);
    }
}
