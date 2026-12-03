package com.example.tripplanner.service;

import org.springframework.stereotype.Service;
import com.example.tripplanner.dto.ProfileStatsResponse;
import com.example.tripplanner.dto.TravelWrappedResponse;

@Service
public class TravelWrappedService {
    private final ProfileStatsService profileStats;

    public TravelWrappedService(ProfileStatsService profileStats) {
        this.profileStats = profileStats;
    }

    public TravelWrappedResponse generateForUser(String email) {
        ProfileStatsResponse stats = profileStats.forUser(email);
        String achievement = stats.completedTrips() >= 10 ? "Master Planner"
                : stats.completedTrips() >= 5 ? "Travel Bug"
                : stats.completedTrips() >= 1 ? "First Adventure" : "Explorer";
        return new TravelWrappedResponse(stats.completedTrips(), stats.destinations(),
                stats.daysTravelled(), stats.favouriteTravelDay(),
                stats.weekdaysTravelled(), achievement);
    }
}
