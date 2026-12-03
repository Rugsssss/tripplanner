package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CreateTripInvitationRequest;
import com.example.tripplanner.dto.TripInvitationResponse;
import com.example.tripplanner.service.TripInvitationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/invitations")
public class TripInvitationController {

    private final TripInvitationService tripInvitationService;

    public TripInvitationController(
            TripInvitationService tripInvitationService) {
        this.tripInvitationService = tripInvitationService;
    }

    @PostMapping("/trips/{tripId}")
    public ResponseEntity<TripInvitationResponse> createInvitation(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateTripInvitationRequest request,
            Authentication authentication) {

        TripInvitationResponse response = tripInvitationService.createInvitation(
                tripId,
                authentication.getName(),
                request);

        URI location = URI.create(
                "/api/invitations/" + response.id());

        return ResponseEntity
                .created(location)
                .body(response);
    }

    @GetMapping("/me")
    public ResponseEntity<List<TripInvitationResponse>> getMyInvitations(
            Authentication authentication) {

        return ResponseEntity.ok(
                tripInvitationService.getMyInvitations(
                        authentication.getName()));
    }

    @PostMapping("/{invitationId}/accept")
    public ResponseEntity<TripInvitationResponse> acceptInvitation(
            @PathVariable Long invitationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                tripInvitationService.acceptInvitation(
                        invitationId,
                        authentication.getName()));
    }

    @PostMapping("/{invitationId}/decline")
    public ResponseEntity<TripInvitationResponse> declineInvitation(
            @PathVariable Long invitationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                tripInvitationService.declineInvitation(
                        invitationId,
                        authentication.getName()));
    }
}