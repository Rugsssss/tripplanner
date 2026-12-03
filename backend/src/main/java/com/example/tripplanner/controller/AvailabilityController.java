package com.example.tripplanner.controller;

import com.example.tripplanner.dto.AvailabilityResponse;
import com.example.tripplanner.dto.CreateAvailabilityRequest;
import com.example.tripplanner.dto.UpdateAvailabilityRequest;
import com.example.tripplanner.service.AvailabilityService;

import com.example.tripplanner.dto.AvailabilityOverlapResponse;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/availability")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(
            AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @PostMapping("/trips/{tripId}")
    public ResponseEntity<AvailabilityResponse> createAvailability(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateAvailabilityRequest request,
            Authentication authentication) {

        AvailabilityResponse response = availabilityService.createAvailability(
                tripId,
                authentication.getName(),
                request);

        URI location = URI.create("/api/availability/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/trips/{tripId}")
    public ResponseEntity<List<AvailabilityResponse>> getTripAvailability(
            @PathVariable Long tripId,
            Authentication authentication) {

        return ResponseEntity.ok(
                availabilityService.getTripAvailability(
                        tripId,
                        authentication.getName()));
    }

    @PutMapping("/{availabilityId}")
    public ResponseEntity<AvailabilityResponse> updateAvailability(
            @PathVariable Long availabilityId,
            @Valid @RequestBody UpdateAvailabilityRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                availabilityService.updateAvailability(
                        availabilityId,
                        authentication.getName(),
                        request));
    }

    @DeleteMapping("/{availabilityId}")
    public ResponseEntity<Void> deleteAvailability(
            @PathVariable Long availabilityId,
            Authentication authentication) {

        availabilityService.deleteAvailability(
                availabilityId,
                authentication.getName());

        return ResponseEntity.noContent().build();
    }

    // overlapt response
    @GetMapping("/trips/{tripId}/overlaps")
    public ResponseEntity<List<AvailabilityOverlapResponse>> getTripOverlaps(
            @PathVariable Long tripId,
            Authentication authentication) {

        return ResponseEntity.ok(
                availabilityService.getTripOverlaps(
                        tripId,
                        authentication.getName()));
    }
}