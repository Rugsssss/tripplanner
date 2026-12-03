package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TripMemberResponse;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripMemberService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trips/{tripId}/members")
public class TripMemberController {

    private final TripMemberService tripMemberService;
    private final TripAccessService tripAccessService;

    public TripMemberController(
            TripMemberService tripMemberService,
            TripAccessService tripAccessService) {
        this.tripMemberService = tripMemberService;
        this.tripAccessService = tripAccessService;
    }

    @GetMapping
    public ResponseEntity<List<TripMemberResponse>> getTripMembers(
            @PathVariable Long tripId,
            Authentication authentication) {
        tripAccessService.requireMember(tripId, authentication.getName());
        return ResponseEntity.ok(tripMemberService.getTripMembers(tripId));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> removeTripMember(
            @PathVariable Long tripId,
            @PathVariable Long userId,
            Authentication authentication) {
        tripMemberService.removeTripMember(
                tripId,
                userId,
                authentication.getName());

        return ResponseEntity.noContent().build();
    }
}
