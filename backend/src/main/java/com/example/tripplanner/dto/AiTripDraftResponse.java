package com.example.tripplanner.dto;

public record AiTripDraftResponse(
        String reply,
        String name,
        String destination,
        String startDate,
        String endDate,
        String description
) {}
