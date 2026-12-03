package com.example.tripplanner.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.tripplanner.dto.FriendActivityResponse;
import com.example.tripplanner.dto.UserSummaryResponse;
import com.example.tripplanner.service.FollowService;

import com.example.tripplanner.dto.FollowStatsResponse;

@RestController
@RequestMapping("/api/follows")
public class FollowController {

    private final FollowService followService;

    public FollowController(FollowService followService) {
        this.followService = followService;
    }

    @GetMapping("/following")
    public ResponseEntity<List<UserSummaryResponse>> getFollowing(
            Authentication authentication) {
        return ResponseEntity.ok(
                followService.getFollowing(authentication.getName()));
    }

    @GetMapping("/activity")
    public ResponseEntity<List<FriendActivityResponse>> getActivity(
            Authentication authentication) {
        return ResponseEntity.ok(
                followService.getFriendActivity(authentication.getName()));
    }

    @PostMapping("/{userId}")
    public ResponseEntity<UserSummaryResponse> follow(
            @PathVariable Long userId,
            Authentication authentication) {
        return ResponseEntity.ok(
                followService.follow(authentication.getName(), userId));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> unfollow(
            @PathVariable Long userId,
            Authentication authentication) {
        followService.unfollow(authentication.getName(), userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/followers")
    public ResponseEntity<List<UserSummaryResponse>> getFollowers(
            Authentication authentication) {

        return ResponseEntity.ok(
                followService.getFollowers(
                        authentication.getName()));
    }

    @GetMapping("/stats")
    public ResponseEntity<FollowStatsResponse> getStats(
            Authentication authentication) {

        return ResponseEntity.ok(
                followService.getStats(
                        authentication.getName()));
    }
}
