package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateTripItemRequest;
import com.example.tripplanner.dto.TripItemResponse;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripItemService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/trips/{tripId}/items")
public class TripItemController {

    private final TripItemService tripItemService;
    private final TripAccessService tripAccessService;

    public TripItemController(
            TripItemService tripItemService,
            TripAccessService tripAccessService) {
        this.tripItemService = tripItemService;
        this.tripAccessService = tripAccessService;
    }

    @GetMapping
    public ResponseEntity<List<TripItemResponse>> getTripItems(
            @PathVariable Long tripId,
            Authentication authentication) {
        tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(tripItemService.getTripItems(tripId));
    }

    @PostMapping
    public ResponseEntity<TripItemResponse> createTripItem(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateTripItemRequest request,
            Authentication authentication) {
        tripAccessService.requireMember(tripId, authentication.getName());
        TripItemResponse response = tripItemService.createTripItem(tripId, request);

        URI location = URI.create(
                "/api/trips/" + tripId + "/items/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/{itemId}")
    public ResponseEntity<TripItemResponse> getTripItem(
            @PathVariable Long tripId,
            @PathVariable Long itemId,
            Authentication authentication) {
        tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(tripItemService.getTripItem(tripId, itemId));
    }

    @PutMapping("/{itemId}")
    public ResponseEntity<TripItemResponse> updateTripItem(
            @PathVariable Long tripId,
            @PathVariable Long itemId,
            @Valid @RequestBody CreateTripItemRequest request,
            Authentication authentication) {
        tripAccessService.requireMember(tripId, authentication.getName());
        return ResponseEntity.ok(
                tripItemService.updateTripItem(tripId, itemId, request));
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> deleteTripItem(
            @PathVariable Long tripId,
            @PathVariable Long itemId,
            Authentication authentication) {
        tripAccessService.requireMember(tripId, authentication.getName());
        tripItemService.deleteTripItem(tripId, itemId);
        return ResponseEntity.noContent().build();
    }
}
