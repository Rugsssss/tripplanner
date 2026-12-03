package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TripBudgetResponse;
import com.example.tripplanner.dto.UpdateTripBudgetRequest;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripBudgetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips/{tripId}/budget")
public class TripBudgetController {

    private final TripBudgetService tripBudgetService;
    private final TripAccessService tripAccessService;

    public TripBudgetController(
            TripBudgetService tripBudgetService,
            TripAccessService tripAccessService) {
        this.tripBudgetService = tripBudgetService;
        this.tripAccessService = tripAccessService;
    }

    // Spending is private to the group, so only members can see it.
    @GetMapping
    public ResponseEntity<TripBudgetResponse> getBudget(
            @PathVariable Long tripId,
            Authentication authentication) {
        Trip trip = tripAccessService
                .requireMember(tripId, authentication.getName())
                .getTrip();
        return ResponseEntity.ok(tripBudgetService.getBudget(trip));
    }

    @PutMapping
    public ResponseEntity<TripBudgetResponse> updateBudget(
            @PathVariable Long tripId,
            @Valid @RequestBody UpdateTripBudgetRequest request,
            Authentication authentication) {
        Trip trip = tripAccessService
                .requireOwner(tripId, authentication.getName())
                .getTrip();
        return ResponseEntity.ok(
                tripBudgetService.updateBudget(trip, request.budget()));
    }
}
