package com.example.tripplanner.service;

import com.example.tripplanner.dto.ProfileStatsResponse;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.model.Trip;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProfileStatsServiceTest {
    @Test
    void onlyCompletedTripsContributeToTravelDays() {
        TripService tripService = mock(TripService.class);
        LocalDate yesterday = LocalDate.now().minusDays(1);
        Trip completed = new Trip();
        completed.setName("Weekend");
        completed.setDestination("Tokyo, Japan");
        completed.setStartDate(yesterday.minusDays(2));
        completed.setEndDate(yesterday);
        Trip upcoming = new Trip();
        upcoming.setName("Later");
        upcoming.setDestination("Berlin, Germany");
        upcoming.setStartDate(LocalDate.now().plusDays(5));
        upcoming.setEndDate(LocalDate.now().plusDays(8));
        when(tripService.getTripsForUser("alice@example.com"))
                .thenReturn(List.of(TripResponse.from(completed), TripResponse.from(upcoming)));

        ProfileStatsResponse stats = new ProfileStatsService(tripService).forUser("alice@example.com");
        assertEquals(2, stats.totalTrips());
        assertEquals(1, stats.completedTrips());
        assertEquals(1, stats.upcomingTrips());
        assertEquals(1, stats.destinations());
        assertEquals(3, stats.daysTravelled());
    }
}
