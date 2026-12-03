package com.example.tripplanner.dto;

public record UpdateProfileRequest(
        String name,
        String email,
        String password,
        String avatar
) {
}