package com.example.tripplanner.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.tripplanner.dto.ProfileStatsResponse;
import com.example.tripplanner.service.ProfileStatsService;

@RestController
public class ProfileStatsController {
    private final ProfileStatsService profileStats;

    public ProfileStatsController(ProfileStatsService profileStats) {
        this.profileStats = profileStats;
    }

    @GetMapping("/api/profile/stats")
    public ResponseEntity<ProfileStatsResponse> stats(Authentication authentication) {
        return ResponseEntity.ok(profileStats.forUser(authentication.getName()));
    }
}
