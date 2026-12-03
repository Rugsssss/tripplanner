package com.example.tripplanner.controller;

import com.example.tripplanner.dto.BookingLinkResponse;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.service.BookingLinkService;
import com.example.tripplanner.service.TripAccessService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/trips/{tripId}/booking-links")
public class BookingLinkController {

    private final BookingLinkService bookingLinkService;
    private final TripAccessService tripAccessService;

    public BookingLinkController(
            BookingLinkService bookingLinkService,
            TripAccessService tripAccessService) {
        this.bookingLinkService = bookingLinkService;
        this.tripAccessService = tripAccessService;
    }

    @GetMapping
    public ResponseEntity<List<BookingLinkResponse>> getBookingLinks(
            @PathVariable Long tripId,
            Authentication authentication) {
        Trip trip = tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(bookingLinkService.getBookingLinks(trip));
    }
}
