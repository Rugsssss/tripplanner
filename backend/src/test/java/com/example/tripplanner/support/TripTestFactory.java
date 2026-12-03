package com.example.tripplanner.support;

import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.dto.UpdateTripRequest;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripVisibility;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class TripTestFactory {

    public static final Long SAMPLE_ID = 1L;

    public static Trip sampleTrip() {
        Trip trip = new Trip();
        trip.setId(SAMPLE_ID);
        trip.setName("Japan 2026");
        trip.setDestination("Tokyo");
        trip.setStartDate(LocalDate.of(2099, 9, 10));
        trip.setEndDate(LocalDate.of(2099, 9, 18));
        trip.setDescription("Autumn trip");
        trip.setCoverImageUrl("https://example.com/image.jpg");
        trip.setVisibility(TripVisibility.PRIVATE);
        trip.setCreatedAt(LocalDateTime.of(2026, 6, 11, 12, 0));
        return trip;
    }

    public static TripResponse sampleTripResponse() {
        return TripResponse.from(sampleTrip());
    }

    public static CreateTripRequest sampleCreateRequest() {
        return new CreateTripRequest(
                "Japan 2026",
                "Tokyo",
                LocalDate.of(2099, 9, 10),
                LocalDate.of(2099, 9, 18),
                "Autumn trip",
                "https://example.com/image.jpg");
    }

    public static UpdateTripRequest sampleUpdateRequest() {
        return new UpdateTripRequest(
                "Japan Autumn 2026",
                "Kyoto",
                LocalDate.of(2099, 10, 1),
                LocalDate.of(2099, 10, 10),
                TripVisibility.PUBLIC);
    }
}
