package com.example.tripplanner.service;

import com.example.tripplanner.dto.BookingLinkResponse;
import com.example.tripplanner.model.Trip;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class BookingLinkServiceTest {

    private final BookingLinkService bookingLinkService = new BookingLinkService();

    @Test
    void getBookingLinks_withDestinationAndDates_returnsFlightsStayAndActivityLinks() {
        Trip trip = trip("Tokyo, Japan",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 10));

        List<BookingLinkResponse> links = bookingLinkService.getBookingLinks(trip);

        assertThat(links)
                .extracting(BookingLinkResponse::category)
                .containsExactly("Flights", "Accommodation", "Activities");

        assertThat(links.get(0).url()).isEqualTo(
                "https://www.google.com/travel/flights?q="
                        + "Flights+to+Tokyo%2C+Japan+on+2026-12-01+through+2026-12-10");
        assertThat(links.get(1).url()).isEqualTo(
                "https://www.booking.com/searchresults.html?ss=Tokyo%2C+Japan"
                        + "&checkin=2026-12-01&checkout=2026-12-10");
        assertThat(links.get(2).url()).isEqualTo(
                "https://www.klook.com/search/result/?query=Tokyo%2C+Japan");
    }

    @Test
    void getBookingLinks_withoutDates_leavesDatesOutOfTheLinks() {
        Trip trip = trip("Paris", null, null);

        List<BookingLinkResponse> links = bookingLinkService.getBookingLinks(trip);

        assertThat(links.get(0).url()).isEqualTo(
                "https://www.google.com/travel/flights?q=Flights+to+Paris");
        assertThat(links.get(1).url()).isEqualTo(
                "https://www.booking.com/searchresults.html?ss=Paris");
    }

    @Test
    void getBookingLinks_forOneDayTrip_checksOutTheNextDay() {
        LocalDate day = LocalDate.of(2026, 12, 1);
        Trip trip = trip("Melbourne", day, day);

        List<BookingLinkResponse> links = bookingLinkService.getBookingLinks(trip);

        assertThat(links.get(1).url())
                .endsWith("&checkin=2026-12-01&checkout=2026-12-02");
    }

    @Test
    void getBookingLinks_withBlankDestination_returnsNoLinks() {
        assertThat(bookingLinkService.getBookingLinks(trip("  ", null, null)))
                .isEmpty();
        assertThat(bookingLinkService.getBookingLinks(trip(null, null, null)))
                .isEmpty();
    }

    private Trip trip(String destination, LocalDate start, LocalDate end) {
        Trip trip = new Trip();
        trip.setId(1L);
        trip.setDestination(destination);
        trip.setStartDate(start);
        trip.setEndDate(end);
        return trip;
    }
}
