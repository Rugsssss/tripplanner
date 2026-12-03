package com.example.tripplanner.dto;

import com.example.tripplanner.model.TripMemberRole;

import java.time.LocalDateTime;

public record TripMemberResponse(
        Long id,
        Long tripId,
        Long userId,
        String userName,
        String userEmail,
        TripMemberRole role,
        LocalDateTime joinedAt) {
}