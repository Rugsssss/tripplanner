package com.example.tripplanner.repository;

import com.example.tripplanner.model.TripAnnouncement;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TripAnnouncementRepository
        extends JpaRepository<TripAnnouncement, Long> {

    List<TripAnnouncement> findByTripIdOrderByCreatedAtDesc(Long tripId);

    Optional<TripAnnouncement> findByIdAndTripId(Long id, Long tripId);

    @Modifying
    @Query("update TripAnnouncement announcement set announcement.createdBy = null "
            + "where announcement.createdBy.id = :userId")
    void clearCreatorByUserId(@Param("userId") Long userId);
}
