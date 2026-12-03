package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripResponse;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class AchievementService {

    private final TripService tripService;

    public AchievementService(
            TripService tripService) {

        this.tripService = tripService;
    }

    public String getTopAchievement(
            String email,
            double totalKm) {

        List<TripResponse> trips =
                tripService.getTripsForUser(email);

        LocalDate today =
                LocalDate.now();

        List<TripResponse> completedTrips =
                trips.stream()
                        .filter(trip ->
                                trip.endDate() != null
                                && trip.endDate()
                                        .isBefore(today))
                        .toList();

        int tripCount =
                completedTrips.size();

        int countryCount =
                (int) completedTrips.stream()
                        .map(TripResponse::destination)
                        .filter(destination -> destination != null)
                        .map(destination -> {
                            String[] parts =
                                    destination.split(",");

                            return parts[
                                    parts.length - 1]
                                            .trim();
                        })
                        .distinct()
                        .count();

        if (totalKm >= 100000) {
            return "Mileage Monster ✈️";
        }

        if (totalKm >= 40075) {
            return "Globe Runner 🌍";
        }

        if (countryCount >= 10) {
            return "World Wanderer 🌏";
        }

        if (countryCount >= 5) {
            return "Globetrotter 🌍";
        }

        if (tripCount >= 20) {
            return "Bucket List Crusher ✅";
        }

        if (tripCount >= 10) {
            return "Master Planner 📅";
        }

        if (tripCount >= 5) {
            return "Travel Bug 🎒";
        }

        return "First Adventure ✈️";
    }
}