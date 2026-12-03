package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TripAnnouncement;
import com.example.tripplanner.dto.CreateTripAnnouncementCommentRequest;
import com.example.tripplanner.dto.TripAnnouncementCommentResponse;
import com.example.tripplanner.dto.TripAnnouncementResponse;
import com.example.tripplanner.service.TripAccessService;
import com.example.tripplanner.service.TripAnnouncementCommentService;
import com.example.tripplanner.service.TripAnnouncementService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/trips/{tripId}/announcements")
public class TripAnnouncementController {

    private final TripAnnouncementService tripAnnouncementService;
    private final TripAnnouncementCommentService commentService;
    private final TripAccessService tripAccessService;

    public TripAnnouncementController(
            TripAnnouncementService tripAnnouncementService,
            TripAnnouncementCommentService commentService,
            TripAccessService tripAccessService) {
        this.tripAnnouncementService = tripAnnouncementService;
        this.commentService = commentService;
        this.tripAccessService = tripAccessService;
    }

    @GetMapping
    public ResponseEntity<List<TripAnnouncementResponse>> getTripAnnouncements(
            @PathVariable Long tripId,
            Authentication authentication) {
        tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(tripAnnouncementService.getTripAnnouncements(tripId));
    }

    @PostMapping
    public ResponseEntity<TripAnnouncementResponse> createTripAnnouncement(
            @PathVariable Long tripId,
            @Valid @RequestBody TripAnnouncement request,
            Authentication authentication) {
        var membership = tripAccessService.requireMember(tripId, authentication.getName());
        TripAnnouncementResponse response =
                tripAnnouncementService.createTripAnnouncement(
                        tripId, request, membership.getUser());

        URI location = URI.create(
                "/api/trips/" + tripId + "/announcements/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @GetMapping("/{announcementId}")
    public ResponseEntity<TripAnnouncementResponse> getTripAnnouncement(
            @PathVariable Long tripId,
            @PathVariable Long announcementId,
            Authentication authentication) {
        tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(
                tripAnnouncementService.getTripAnnouncement(tripId, announcementId));
    }

    @PutMapping("/{announcementId}")
    public ResponseEntity<TripAnnouncementResponse> updateTripAnnouncement(
            @PathVariable Long tripId,
            @PathVariable Long announcementId,
            @Valid @RequestBody TripAnnouncement request,
            Authentication authentication) {
        var membership = tripAccessService.requireMember(tripId, authentication.getName());
        return ResponseEntity.ok(
                tripAnnouncementService.updateTripAnnouncement(
                        tripId, announcementId, request, membership.getUser().getId()));
    }

    @DeleteMapping("/{announcementId}")
    public ResponseEntity<Void> deleteTripAnnouncement(
            @PathVariable Long tripId,
            @PathVariable Long announcementId,
            Authentication authentication) {
        var membership = tripAccessService.requireMember(tripId, authentication.getName());
        tripAnnouncementService.deleteTripAnnouncement(
                tripId, announcementId, membership.getUser().getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{announcementId}/comments")
    public ResponseEntity<List<TripAnnouncementCommentResponse>> getComments(
            @PathVariable Long tripId,
            @PathVariable Long announcementId,
            Authentication authentication) {
        tripAccessService.requireCanView(tripId, authentication.getName());
        return ResponseEntity.ok(commentService.getComments(tripId, announcementId));
    }

    @PostMapping("/{announcementId}/comments")
    public ResponseEntity<TripAnnouncementCommentResponse> createComment(
            @PathVariable Long tripId,
            @PathVariable Long announcementId,
            @Valid @RequestBody CreateTripAnnouncementCommentRequest request,
            Authentication authentication) {
        tripAccessService.requireMember(tripId, authentication.getName());
        TripAnnouncementCommentResponse response = commentService.createComment(
                tripId,
                announcementId,
                authentication.getName(),
                request);

        URI location = URI.create(
                "/api/trips/" + tripId + "/announcements/" + announcementId
                        + "/comments/" + response.id());
        return ResponseEntity.created(location).body(response);
    }
}
