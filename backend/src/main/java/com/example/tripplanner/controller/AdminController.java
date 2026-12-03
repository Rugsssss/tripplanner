package com.example.tripplanner.controller;

import com.example.tripplanner.dto.AdminTripTemplateRequest;
import com.example.tripplanner.dto.TripResponse;
import com.example.tripplanner.service.TripService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin/templates")
public class AdminController {

    private final TripService tripService;

    public AdminController(TripService tripService) {
        this.tripService = tripService;
    }

    @GetMapping
    public List<TripResponse> getTemplates() {
        return tripService.getAdminTemplates();
    }

    @PostMapping
    public ResponseEntity<TripResponse> createTemplate(
            @Valid @RequestBody AdminTripTemplateRequest request,
            Authentication authentication) {
        TripResponse response = tripService.createAdminTemplate(
                request,
                authentication.getName());

        return ResponseEntity
                .created(URI.create("/api/admin/templates/" + response.id()))
                .body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TripResponse> updateTemplate(
            @PathVariable Long id,
            @Valid @RequestBody AdminTripTemplateRequest request) {
        return ResponseEntity.ok(
                tripService.updateAdminTemplate(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        tripService.deleteAdminTemplate(id);
        return ResponseEntity.noContent().build();
    }
}
