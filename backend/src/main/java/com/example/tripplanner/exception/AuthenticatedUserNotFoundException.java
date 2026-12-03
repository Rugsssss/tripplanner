package com.example.tripplanner.exception;

public class AuthenticatedUserNotFoundException extends RuntimeException {

    public AuthenticatedUserNotFoundException(String email) {
        super("Authenticated user not found: " + email);
    }
}