package com.example.tripplanner.repository;

import com.example.tripplanner.model.TripItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

import java.util.List;

public interface TripItemRepository extends JpaRepository<TripItem, Long> {

    List<TripItem> findByTripIdOrderByItemDateAscItemTimeAsc(Long tripId);

    Optional<TripItem> findByIdAndTripId(Long id, Long tripId);

    List<TripItem> findByTripIdAndItemDate(Long tripId, LocalDate itemDate);
}