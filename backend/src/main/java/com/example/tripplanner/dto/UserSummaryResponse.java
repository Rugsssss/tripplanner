package com.example.tripplanner.dto;

import com.example.tripplanner.model.UserAccount;

public record UserSummaryResponse(
        Long id,
        String name,
        String email,
        String handle) {

    public static UserSummaryResponse from(UserAccount user) {
        return new UserSummaryResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                deriveHandle(user.getEmail(), user.getName()));
    }

    private static String deriveHandle(String email, String name) {
        if (email != null && email.contains("@")) {
            return email.substring(0, email.indexOf('@')).toLowerCase();
        }
        if (name != null) {
            return name.trim().toLowerCase().replaceAll("\\s+", "");
        }
        return "user";
    }
}
