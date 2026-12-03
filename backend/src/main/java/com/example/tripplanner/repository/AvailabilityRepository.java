package com.example.tripplanner.repository;

import com.example.tripplanner.model.Availability;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {

    List<Availability> findByTripIdOrderByDateAscStartTimeAsc(Long tripId);

    List<Availability> findByTripIdAndDateOrderByStartTimeAsc(
            Long tripId,
            LocalDate date);

    Optional<Availability> findByIdAndUserId(
            Long availabilityId,
            Long userId);

    void deleteByUserId(Long userId);
}