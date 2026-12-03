package com.example.tripplanner.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.example.tripplanner.dto.AiBudgetRequest;
import com.example.tripplanner.dto.AiBudgetResponse;
import com.example.tripplanner.dto.AiItineraryRequest;
import com.example.tripplanner.dto.AiItineraryResponse;
import com.example.tripplanner.dto.AiRecommendationsRequest;
import com.example.tripplanner.dto.AiRecommendationsResponse;
import com.example.tripplanner.dto.AiTripDraftRequest;
import com.example.tripplanner.dto.AiTripDraftResponse;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.service.AiPlannerService;
import com.example.tripplanner.service.AiRateLimiter;
import com.example.tripplanner.service.TripAccessService;

import jakarta.validation.Valid;

/**
 * AI planning help for trip members. These endpoints only suggest; adding a
 * suggestion goes through the normal POST /api/trips/{tripId}/items.
 */
@RestController
public class AiPlannerController {

    private final AiPlannerService aiPlannerService;
    private final TripAccessService tripAccessService;
    private final AiRateLimiter aiRateLimiter;

    public AiPlannerController(
            AiPlannerService aiPlannerService,
            TripAccessService tripAccessService,
            AiRateLimiter aiRateLimiter) {
        this.aiPlannerService = aiPlannerService;
        this.tripAccessService = tripAccessService;
        this.aiRateLimiter = aiRateLimiter;
    }

    // lets the frontend explain a missing API key instead of showing errors
    @GetMapping("/api/ai/status")
    public ResponseEntity<Map<String, Boolean>> status() {
        return ResponseEntity.ok(Map.of("enabled", aiPlannerService.isEnabled()));
    }

    @PostMapping("/api/ai/trip-draft")
    public ResponseEntity<AiTripDraftResponse> draftTrip(
            @Valid @RequestBody AiTripDraftRequest request,
            Authentication authentication) {
        aiRateLimiter.check(authentication.getName());
        return ResponseEntity.ok(aiPlannerService.draftTrip(request));
    }

    @PostMapping("/api/trips/{tripId}/ai/itinerary")
    public ResponseEntity<AiItineraryResponse> draftItinerary(
            @PathVariable Long tripId,
            @Valid @RequestBody AiItineraryRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                aiPlannerService.draftItinerary(memberTrip(tripId, authentication), request));
    }

    @PostMapping("/api/trips/{tripId}/ai/recommendations")
    public ResponseEntity<AiRecommendationsResponse> recommend(
            @PathVariable Long tripId,
            @Valid @RequestBody AiRecommendationsRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                aiPlannerService.recommend(memberTrip(tripId, authentication), request));
    }

    @PostMapping("/api/trips/{tripId}/ai/budget")
    public ResponseEntity<AiBudgetResponse> estimateBudget(
            @PathVariable Long tripId,
            @Valid @RequestBody AiBudgetRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                aiPlannerService.estimateBudget(memberTrip(tripId, authentication), request));
    }

    // Membership first, so people outside the trip can't use up anyone's allowance.
    private Trip memberTrip(Long tripId, Authentication authentication) {
        Trip trip = tripAccessService.requireMember(tripId, authentication.getName()).getTrip();
        aiRateLimiter.check(authentication.getName());
        return trip;
    }
}
