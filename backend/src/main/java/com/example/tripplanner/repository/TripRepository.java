package com.example.tripplanner.repository;

import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripVisibility;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TripRepository extends JpaRepository<Trip, Long> {

    List<Trip> findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(
            TripVisibility visibility);
}
