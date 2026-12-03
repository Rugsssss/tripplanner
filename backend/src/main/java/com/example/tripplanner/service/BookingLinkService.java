package com.example.tripplanner.service;

import com.example.tripplanner.dto.BookingLinkResponse;
import com.example.tripplanner.model.Trip;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

/**
 * Builds search links on travel sites for a trip's destination and dates.
 * The links are plain search URLs, so no provider API keys are needed.
 */
@Service
public class BookingLinkService {

    public List<BookingLinkResponse> getBookingLinks(Trip trip) {
        String destination = trip.getDestination();
        if (destination == null || destination.isBlank()) {
            return List.of();
        }

        destination = destination.trim();
        LocalDate start = trip.getStartDate();
        LocalDate end = trip.getEndDate();

        return List.of(
                new BookingLinkResponse(
                        "Google Flights",
                        "Flights",
                        flightsUrl(destination, start, end)),
                new BookingLinkResponse(
                        "Booking.com",
                        "Accommodation",
                        accommodationUrl(destination, start, end)),
                new BookingLinkResponse(
                        "Klook",
                        "Activities",
                        "https://www.klook.com/search/result/?query="
                                + encode(destination)));
    }

    // Google Flights reads a plain-English query, so no airport codes are needed.
    private String flightsUrl(String destination, LocalDate start, LocalDate end) {
        StringBuilder query = new StringBuilder("Flights to ").append(destination);

        if (start != null) {
            query.append(" on ").append(start);
        }

        if (start != null && end != null) {
            query.append(" through ").append(end);
        }

        return "https://www.google.com/travel/flights?q=" + encode(query.toString());
    }

    private String accommodationUrl(String destination, LocalDate start, LocalDate end) {
        String url = "https://www.booking.com/searchresults.html?ss=" + encode(destination);

        if (start == null || end == null) {
            return url;
        }

        // Booking.com needs at least one night, so a one-day trip checks out the next day.
        LocalDate checkout = end.isAfter(start) ? end : start.plusDays(1);
        return url + "&checkin=" + start + "&checkout=" + checkout;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
