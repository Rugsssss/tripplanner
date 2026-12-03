package com.example.tripplanner.dto;

import com.example.tripplanner.model.UserRole;
import java.time.LocalDateTime;

public record UserAccountResponse(
        Long id,
        String name,
        String email,
        String avatar,
        LocalDateTime createdAt,
        UserRole role) {

    public UserAccountResponse(
            Long id,
            String name,
            String email,
            String avatar,
            LocalDateTime createdAt) {
        this(id, name, email, avatar, createdAt, UserRole.USER);
    }
}
