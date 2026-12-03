package com.example.tripplanner.dto;

public record TravelWrappedResponse(
        int tripCount,
        int destinationCount,
        int daysTravelled,
        String favouriteTravelDay,
        int weekdaysTravelled,
        String topAchievement
) {}
