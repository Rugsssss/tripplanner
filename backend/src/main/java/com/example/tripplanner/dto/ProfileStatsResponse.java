package com.example.tripplanner.dto;

public record ProfileStatsResponse(
        int totalTrips,
        int completedTrips,
        int upcomingTrips,
        int activeTrips,
        int destinations,
        int daysTravelled,
        int weekdaysTravelled,
        int weekendDaysTravelled,
        int mondayDays,
        int fridayDays,
        String favouriteTravelDay
) {}
