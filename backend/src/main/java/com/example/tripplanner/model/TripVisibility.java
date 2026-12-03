package com.example.tripplanner.model;

public enum TripVisibility {
    PRIVATE,
    PUBLIC;

    public static TripVisibility orDefault(TripVisibility visibility) {
        return visibility == null ? PRIVATE : visibility;
    }
}
