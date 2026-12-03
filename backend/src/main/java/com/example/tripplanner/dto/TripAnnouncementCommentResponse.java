package com.example.tripplanner.dto;

import java.time.LocalDateTime;

public record TripAnnouncementCommentResponse(
        Long id,
        Long announcementId,
        Long parentCommentId,
        Long authorId,
        String authorName,
        String authorAvatar,
        String content,
        LocalDateTime createdAt
) {
}
