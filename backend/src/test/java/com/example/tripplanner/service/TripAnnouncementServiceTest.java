package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripAnnouncement;
import com.example.tripplanner.dto.TripAnnouncementResponse;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.exception.TripAnnouncementNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TripAnnouncementServiceTest {

    @Mock
    private TripAnnouncementRepository tripAnnouncementRepository;

    @Mock
    private TripRepository tripRepository;

    @InjectMocks
    private TripAnnouncementService tripAnnouncementService;

    @Test
    void getTripAnnouncements_whenTripExists_returnsMappedAnnouncements() {
        Long tripId = 1L;
        Trip trip = new Trip();
        trip.setId(tripId);

        com.example.tripplanner.model.TripAnnouncement announcement =
                new com.example.tripplanner.model.TripAnnouncement();
        announcement.setId(10L);
        announcement.setTrip(trip);
        announcement.setTitle("Meeting point");
        announcement.setContent("Meet in the hotel lobby.");
        announcement.setCreatedAt(LocalDateTime.of(2026, 10, 1, 12, 0));

        when(tripRepository.existsById(tripId)).thenReturn(true);
        when(tripAnnouncementRepository.findByTripIdOrderByCreatedAtDesc(tripId))
                .thenReturn(List.of(announcement));

        List<TripAnnouncementResponse> result =
                tripAnnouncementService.getTripAnnouncements(tripId);

        assertThat(result).containsExactly(new TripAnnouncementResponse(
                10L,
                tripId,
                null,
                "Meeting point",
                "Meet in the hotel lobby.",
                LocalDateTime.of(2026, 10, 1, 12, 0)));
    }

    @Test
    void createTripAnnouncement_whenTripExists_savesAndReturnsResponse() {
        Long tripId = 1L;
        Trip trip = new Trip();
        trip.setId(tripId);
        TripAnnouncement request =
                new TripAnnouncement("Meeting point", "Meet in the hotel lobby.");
        UserAccount creator = new UserAccount();
        creator.setId(5L);

        when(tripRepository.findById(tripId)).thenReturn(Optional.of(trip));
        when(tripAnnouncementRepository.save(any(
                com.example.tripplanner.model.TripAnnouncement.class)))
                .thenAnswer(invocation -> {
                    com.example.tripplanner.model.TripAnnouncement saved =
                            invocation.getArgument(0);
                    saved.setId(10L);
                    saved.setCreatedAt(LocalDateTime.of(2026, 10, 1, 12, 0));
                    return saved;
                });

        TripAnnouncementResponse response =
                tripAnnouncementService.createTripAnnouncement(tripId, request, creator);

        assertThat(response).isEqualTo(new TripAnnouncementResponse(
                10L,
                tripId,
                5L,
                request.title(),
                request.content(),
                LocalDateTime.of(2026, 10, 1, 12, 0)));
        verify(tripAnnouncementRepository).save(any(
                com.example.tripplanner.model.TripAnnouncement.class));
    }

    @Test
    void getTripAnnouncement_whenAnnouncementDoesNotExist_throwsNotFound() {
        Long tripId = 1L;
        Long announcementId = 10L;
        when(tripRepository.existsById(tripId)).thenReturn(true);
        when(tripAnnouncementRepository.findByIdAndTripId(announcementId, tripId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                tripAnnouncementService.getTripAnnouncement(tripId, announcementId))
                .isInstanceOf(TripAnnouncementNotFoundException.class)
                .hasMessage("Trip announcement not found: 10 for trip: 1");
    }

    @Test
    void updateTripAnnouncement_whenUserIsNotCreator_throwsForbidden() {
        Long tripId = 1L;
        Long announcementId = 10L;
        Trip trip = new Trip();
        trip.setId(tripId);
        UserAccount creator = new UserAccount();
        creator.setId(5L);
        com.example.tripplanner.model.TripAnnouncement announcement =
                new com.example.tripplanner.model.TripAnnouncement();
        announcement.setTrip(trip);
        announcement.setCreatedBy(creator);

        when(tripRepository.existsById(tripId)).thenReturn(true);
        when(tripAnnouncementRepository.findByIdAndTripId(announcementId, tripId))
                .thenReturn(Optional.of(announcement));

        assertThatThrownBy(() -> tripAnnouncementService.updateTripAnnouncement(
                tripId,
                announcementId,
                new TripAnnouncement("Changed", "Changed content"),
                6L))
                .isInstanceOf(TripMemberAccessDeniedException.class)
                .hasMessage("Only the announcement creator can edit or delete it");
        verify(tripAnnouncementRepository, never()).save(announcement);
    }

    @Test
    void deleteTripAnnouncement_whenUserIsNotCreator_doesNotDelete() {
        Long tripId = 1L;
        Long announcementId = 10L;
        Trip trip = new Trip();
        trip.setId(tripId);
        UserAccount creator = new UserAccount();
        creator.setId(5L);
        com.example.tripplanner.model.TripAnnouncement announcement =
                new com.example.tripplanner.model.TripAnnouncement();
        announcement.setTrip(trip);
        announcement.setCreatedBy(creator);

        when(tripRepository.existsById(tripId)).thenReturn(true);
        when(tripAnnouncementRepository.findByIdAndTripId(announcementId, tripId))
                .thenReturn(Optional.of(announcement));

        assertThatThrownBy(() ->
                tripAnnouncementService.deleteTripAnnouncement(tripId, announcementId, 6L))
                .isInstanceOf(TripMemberAccessDeniedException.class);

        verify(tripAnnouncementRepository, never()).delete(announcement);
    }
}
