package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateTripAnnouncementCommentRequest;
import com.example.tripplanner.dto.TripAnnouncementCommentResponse;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.TripAnnouncementCommentNotFoundException;
import com.example.tripplanner.exception.TripAnnouncementNotFoundException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.TripAnnouncement;
import com.example.tripplanner.model.TripAnnouncementComment;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripAnnouncementCommentRepository;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TripAnnouncementCommentService {

    private final TripAnnouncementCommentRepository commentRepository;
    private final TripAnnouncementRepository announcementRepository;
    private final TripRepository tripRepository;
    private final UserAccountRepository userAccountRepository;

    public TripAnnouncementCommentService(
            TripAnnouncementCommentRepository commentRepository,
            TripAnnouncementRepository announcementRepository,
            TripRepository tripRepository,
            UserAccountRepository userAccountRepository) {
        this.commentRepository = commentRepository;
        this.announcementRepository = announcementRepository;
        this.tripRepository = tripRepository;
        this.userAccountRepository = userAccountRepository;
    }

    public List<TripAnnouncementCommentResponse> getComments(
            Long tripId,
            Long announcementId) {
        requireTrip(tripId);
        requireAnnouncement(tripId, announcementId);

        return commentRepository
                .findByAnnouncementIdOrderByCreatedAtAscIdAsc(announcementId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public TripAnnouncementCommentResponse createComment(
            Long tripId,
            Long announcementId,
            String email,
            CreateTripAnnouncementCommentRequest request) {
        var trip = requireTrip(tripId);
        if (trip.hasEnded()) {
            throw new TripEndedException();
        }

        TripAnnouncement announcement = requireAnnouncement(tripId, announcementId);
        UserAccount author = userAccountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(email));

        TripAnnouncementComment comment = new TripAnnouncementComment();
        comment.setAnnouncement(announcement);
        comment.setAuthorId(author.getId());
        comment.setAuthorName(author.getName());
        comment.setAuthorAvatar(author.getAvatar());
        comment.setContent(request.content());

        if (request.parentCommentId() != null) {
            TripAnnouncementComment parent = commentRepository
                    .findByIdAndAnnouncementId(
                            request.parentCommentId(),
                            announcementId)
                    .orElseThrow(() -> new TripAnnouncementCommentNotFoundException(
                            announcementId,
                            request.parentCommentId()));
            comment.setParentComment(parent);
        }

        return toResponse(commentRepository.save(comment));
    }

    private com.example.tripplanner.model.Trip requireTrip(Long tripId) {
        return tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));
    }

    private TripAnnouncement requireAnnouncement(Long tripId, Long announcementId) {
        return announcementRepository.findByIdAndTripId(announcementId, tripId)
                .orElseThrow(() ->
                        new TripAnnouncementNotFoundException(tripId, announcementId));
    }

    private TripAnnouncementCommentResponse toResponse(
            TripAnnouncementComment comment) {
        return new TripAnnouncementCommentResponse(
                comment.getId(),
                comment.getAnnouncement().getId(),
                comment.getParentComment() == null
                        ? null
                        : comment.getParentComment().getId(),
                comment.getAuthorId(),
                comment.getAuthorName(),
                comment.getAuthorAvatar(),
                comment.getContent(),
                comment.getCreatedAt());
    }
}
