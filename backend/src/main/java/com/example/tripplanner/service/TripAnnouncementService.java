package com.example.tripplanner.service;

import com.example.tripplanner.dto.TripAnnouncementResponse;
import com.example.tripplanner.exception.TripMemberAccessDeniedException;
import com.example.tripplanner.exception.TripAnnouncementNotFoundException;
import com.example.tripplanner.exception.TripNotFoundException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripAnnouncement;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.TripAnnouncementRepository;
import com.example.tripplanner.repository.TripRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

@Service
public class TripAnnouncementService {

    private final TripAnnouncementRepository tripAnnouncementRepository;
    private final TripRepository tripRepository;

    public TripAnnouncementService(
            TripAnnouncementRepository tripAnnouncementRepository,
            TripRepository tripRepository) {
        this.tripAnnouncementRepository = tripAnnouncementRepository;
        this.tripRepository = tripRepository;
    }

    public List<TripAnnouncementResponse> getTripAnnouncements(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        return tripAnnouncementRepository
                .findByTripIdOrderByCreatedAtDesc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public TripAnnouncementResponse createTripAnnouncement(
            Long tripId,
            com.example.tripplanner.dto.TripAnnouncement request,
            UserAccount creator) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripNotFoundException(tripId));

        TripAnnouncement announcement = new TripAnnouncement();
        announcement.setTrip(trip);
        announcement.setCreatedBy(creator);
        applyRequest(announcement, request);

        return toResponse(tripAnnouncementRepository.save(announcement));
    }

    public TripAnnouncementResponse getTripAnnouncement(
            Long tripId,
            Long announcementId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        return toResponse(findAnnouncement(tripId, announcementId));
    }

    public TripAnnouncementResponse updateTripAnnouncement(
            Long tripId,
            Long announcementId,
            com.example.tripplanner.dto.TripAnnouncement request,
            Long userId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        TripAnnouncement announcement = findAnnouncement(tripId, announcementId);
        requireOwner(announcement, userId);
        applyRequest(announcement, request);

        return toResponse(tripAnnouncementRepository.save(announcement));
    }

    public void deleteTripAnnouncement(Long tripId, Long announcementId, Long userId) {
        if (!tripRepository.existsById(tripId)) {
            throw new TripNotFoundException(tripId);
        }

        TripAnnouncement announcement = findAnnouncement(tripId, announcementId);
        requireOwner(announcement, userId);
        tripAnnouncementRepository.delete(announcement);
    }

    private void requireOwner(TripAnnouncement announcement, Long userId) {
        if (announcement.getCreatedBy() == null
                || !Objects.equals(announcement.getCreatedBy().getId(), userId)) {
            throw new TripMemberAccessDeniedException(
                    "Only the announcement creator can edit or delete it");
        }
    }

    private TripAnnouncement findAnnouncement(
            Long tripId,
            Long announcementId) {
        return tripAnnouncementRepository.findByIdAndTripId(announcementId, tripId)
                .orElseThrow(() ->
                        new TripAnnouncementNotFoundException(tripId, announcementId));
    }

    private void applyRequest(
            TripAnnouncement announcement,
            com.example.tripplanner.dto.TripAnnouncement request) {
        announcement.setTitle(request.title());
        announcement.setContent(request.content());
    }

    private TripAnnouncementResponse toResponse(
            TripAnnouncement announcement) {
        return new TripAnnouncementResponse(
                announcement.getId(),
                announcement.getTrip().getId(),
                announcement.getCreatedBy() == null
                        ? null
                        : announcement.getCreatedBy().getId(),
                announcement.getTitle(),
                announcement.getContent(),
                announcement.getCreatedAt());
    }
}
