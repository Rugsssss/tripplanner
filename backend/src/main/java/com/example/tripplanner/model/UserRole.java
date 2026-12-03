package com.example.tripplanner.model;

public enum UserRole {
    USER,
    ADMIN;

    public static UserRole orDefault(UserRole role) {
        return role == null ? USER : role;
    }
}
