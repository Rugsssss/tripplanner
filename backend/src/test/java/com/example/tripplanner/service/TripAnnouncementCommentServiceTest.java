package com.example.tripplanner.service;

import com.example.tripplanner.dto.CreateTripAnnouncementCommentRequest;
import com.example.tripplanner.dto.TripAnnouncementCommentResponse;
import com.example.tripplanner.exception.TripAnnouncementCommentNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripAnnouncement;
import com.example.tripplanner.model.TripAnnouncementComment;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripAnnouncementCommentRepository;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripAnnouncementCommentServiceTest {

    @Mock
    private TripAnnouncementCommentRepository commentRepository;

    @Mock
    private TripAnnouncementRepository announcementRepository;

    @Mock
    private TripRepository tripRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @InjectMocks
    private TripAnnouncementCommentService commentService;

    @Test
    void createComment_withParent_savesReplyUsingAuthenticatedAuthor() {
        Long tripId = 1L;
        Long announcementId = 2L;
        Long parentId = 3L;
        Trip trip = new Trip();
        trip.setId(tripId);
        TripAnnouncement announcement = new TripAnnouncement();
        announcement.setId(announcementId);
        UserAccount author = new UserAccount();
        author.setId(4L);
        author.setEmail("traveller@example.com");
        author.setName("Alex Traveller");
        author.setAvatar("avatar.png");
        TripAnnouncementComment parent = new TripAnnouncementComment();
        parent.setId(parentId);
        parent.setAnnouncement(announcement);
        LocalDateTime createdAt = LocalDateTime.of(2026, 10, 29, 11, 0);

        when(tripRepository.findById(tripId)).thenReturn(Optional.of(trip));
        when(announcementRepository.findByIdAndTripId(announcementId, tripId))
                .thenReturn(Optional.of(announcement));
        when(userAccountRepository.findByEmailIgnoreCase(author.getEmail()))
                .thenReturn(Optional.of(author));
        when(commentRepository.findByIdAndAnnouncementId(parentId, announcementId))
                .thenReturn(Optional.of(parent));
        when(commentRepository.save(any(TripAnnouncementComment.class)))
                .thenAnswer(invocation -> {
                    TripAnnouncementComment saved = invocation.getArgument(0);
                    saved.setId(5L);
                    saved.setCreatedAt(createdAt);
                    return saved;
                });

        TripAnnouncementCommentResponse response = commentService.createComment(
                tripId,
                announcementId,
                author.getEmail(),
                new CreateTripAnnouncementCommentRequest("I'll be there!", parentId));

        assertThat(response).isEqualTo(new TripAnnouncementCommentResponse(
                5L,
                announcementId,
                parentId,
                author.getId(),
                author.getName(),
                author.getAvatar(),
                "I'll be there!",
                createdAt));
        verify(commentRepository).save(any(TripAnnouncementComment.class));
    }

    @Test
    void createComment_whenParentBelongsToAnotherAnnouncement_throwsNotFound() {
        Long tripId = 1L;
        Long announcementId = 2L;
        Long parentId = 3L;
        Trip trip = new Trip();
        TripAnnouncement announcement = new TripAnnouncement();
        UserAccount author = new UserAccount();
        author.setEmail("traveller@example.com");

        when(tripRepository.findById(tripId)).thenReturn(Optional.of(trip));
        when(announcementRepository.findByIdAndTripId(announcementId, tripId))
                .thenReturn(Optional.of(announcement));
        when(userAccountRepository.findByEmailIgnoreCase(author.getEmail()))
                .thenReturn(Optional.of(author));
        when(commentRepository.findByIdAndAnnouncementId(parentId, announcementId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> commentService.createComment(
                tripId,
                announcementId,
                author.getEmail(),
                new CreateTripAnnouncementCommentRequest("A reply", parentId)))
                .isInstanceOf(TripAnnouncementCommentNotFoundException.class)
                .hasMessage("Comment not found: 3 for announcement: 2");
    }
}
