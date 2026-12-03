package com.example.tripplanner.repository;

import com.example.tripplanner.model.TripAnnouncementComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TripAnnouncementCommentRepository
        extends JpaRepository<TripAnnouncementComment, Long> {

    List<TripAnnouncementComment> findByAnnouncementIdOrderByCreatedAtAscIdAsc(
            Long announcementId);

    Optional<TripAnnouncementComment> findByIdAndAnnouncementId(
            Long id,
            Long announcementId);
}
