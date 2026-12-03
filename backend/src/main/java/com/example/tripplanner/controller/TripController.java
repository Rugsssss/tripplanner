package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CopyTripRequest;
import com.example.tripplanner.dto.CreateTripRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.dto.UpdateTripRequest;
import com.example.tripplanner.dto.UpdateTripVisibilityRequest;
import com.example.tripplanner.service.TripMemberService;
import com.example.tripplanner.service.TripService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;
    private final TripMemberService tripMemberService;

    public TripController(
            TripService tripService,
            TripMemberService tripMemberService) {
        this.tripService = tripService;
        this.tripMemberService = tripMemberService;
    }

    @GetMapping
    public List<TripResponse> getMyTrips(Authentication authentication) {
        return tripService.getTripsForUser(authentication.getName());
    }

    @GetMapping("/me")
    public List<TripResponse> getMyTripsAlias(Authentication authentication) {
        return tripService.getTripsForUser(authentication.getName());
    }

    @GetMapping("/public")
    public List<TripResponse> getPublicTrips() {
        return tripService.getPublicTrips();
    }

    @GetMapping("/{id}")
    public ResponseEntity<TripResponse> getTripById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(
                tripService.getTripForViewer(id, authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<TripResponse> createTrip(
            @Valid @RequestBody CreateTripRequest request,
            Authentication authentication) {
        TripResponse response = tripService.createTrip(request);

        tripMemberService.addTripOwner(
                response.id(),
                authentication.getName());

        URI location = URI.create("/api/trips/" + response.id());

        return ResponseEntity
                .created(location)
                .body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TripResponse> updateTrip(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTripRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                tripService.updateTrip(
                        id,
                        authentication.getName(),
                        request));
    }

    @PutMapping("/{id}/visibility")
    public ResponseEntity<TripResponse> updateVisibility(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTripVisibilityRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                tripService.updateVisibility(
                        id,
                        authentication.getName(),
                        request.visibility()));
    }

    @PostMapping("/{id}/copy")
    public ResponseEntity<TripResponse> copyPublicTrip(
            @PathVariable Long id,
            @Valid @RequestBody CopyTripRequest request,
            Authentication authentication) {
        TripResponse response = tripService.copyPublicTrip(
                id,
                authentication.getName(),
                request);

        return ResponseEntity
                .created(URI.create("/api/trips/" + response.id()))
                .body(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTrip(
            @PathVariable Long id,
            Authentication authentication) {
        tripService.deleteTrip(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
