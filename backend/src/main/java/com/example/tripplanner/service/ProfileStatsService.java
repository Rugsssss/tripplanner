package com.example.tripplanner.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.example.tripplanner.dto.ProfileStatsResponse;
import com.example.tripplanner.dto.TripResponse;

@Service
public class ProfileStatsService {
    private final TripService trips;

    public ProfileStatsService(TripService trips) {
        this.trips = trips;
    }

    public ProfileStatsResponse forUser(String email) {
        List<TripResponse> all = trips.getTripsForUser(email);
        LocalDate today = LocalDate.now();
        List<TripResponse> completed = all.stream()
                .filter(t -> t.endDate() != null && t.endDate().isBefore(today))
                .toList();

        int upcoming = (int) all.stream()
                .filter(t -> t.startDate() != null && t.startDate().isAfter(today))
                .count();
        int active = (int) all.stream()
                .filter(t -> t.startDate() != null && !t.startDate().isAfter(today)
                        && t.endDate() != null && !t.endDate().isBefore(today))
                .count();
        int destinations = (int) completed.stream()
                .map(TripResponse::destination).filter(d -> d != null && !d.isBlank())
                .map(d -> d.trim().toLowerCase(java.util.Locale.ROOT))
                .distinct().count();

        Set<LocalDate> travelDates = new HashSet<>();
        for (TripResponse trip : completed) {
            if (trip.startDate() == null) continue;
            LocalDate day = trip.startDate();
            // Cap an unusually long trip so one corrupt row cannot block this page.
            for (int i = 0; i < 3660 && !day.isAfter(trip.endDate()); i++) {
                travelDates.add(day);
                day = day.plusDays(1);
            }
        }

        Map<DayOfWeek, Integer> days = new HashMap<>();
        for (LocalDate date : travelDates) {
            days.merge(date.getDayOfWeek(), 1, Integer::sum);
        }
        int weekdays = (int) travelDates.stream()
                .filter(d -> d.getDayOfWeek() != DayOfWeek.SATURDAY
                        && d.getDayOfWeek() != DayOfWeek.SUNDAY).count();
        int mondays = days.getOrDefault(DayOfWeek.MONDAY, 0);
        int fridays = days.getOrDefault(DayOfWeek.FRIDAY, 0);
        String favourite = days.entrySet().stream()
                .sorted((a, b) -> {
                    int count = b.getValue().compareTo(a.getValue());
                    return count != 0 ? count : a.getKey().compareTo(b.getKey());
                })
                .map(e -> e.getKey().toString().replace('_', ' '))
                .findFirst().orElse("None");

        return new ProfileStatsResponse(all.size(), completed.size(), upcoming, active,
                destinations, travelDates.size(), weekdays, travelDates.size() - weekdays,
                mondays, fridays, favourite);
    }
}
