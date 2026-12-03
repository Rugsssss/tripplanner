package com.example.tripplanner.dto;

public record BookingLinkResponse(
        String provider,
        String category,
        String url
) {
}
