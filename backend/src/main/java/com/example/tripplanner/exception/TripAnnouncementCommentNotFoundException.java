package com.example.tripplanner.exception;

public class TripAnnouncementCommentNotFoundException extends RuntimeException {

    public TripAnnouncementCommentNotFoundException(Long announcementId, Long commentId) {
        super("Comment not found: " + commentId + " for announcement: " + announcementId);
    }
}
