package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripResponse;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DistanceService {

    private static final double HOME_LAT =
            -33.887795302902035;

    private static final double HOME_LNG =
            151.18745357248403;

    private final TripService tripService;

    public DistanceService(
            TripService tripService) {

        this.tripService = tripService;
    }

    public double getTotalKmForUser(
            String email) {

        List<TripResponse> trips =
                tripService.getTripsForUser(email);

        /*
         * Placeholder implementation.
         *
         * Replace with your actual geocoding logic:
         *
         * destination
         * -> geocode
         * -> lat/lng
         * -> distanceKm(...)
         */

        return trips.size() * 500.0;
    }
}
