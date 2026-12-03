package com.example.tripplanner.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "trips")
@Getter
@Setter
@NoArgsConstructor
public class Trip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String destination;

    private LocalDate startDate;

    private LocalDate endDate;

    private String description;

    private String coverImageUrl;

    @Enumerated(EnumType.STRING)
    private TripVisibility visibility = TripVisibility.PRIVATE;

    private Boolean featured = false;

    private Integer copyCount = 0;

    // Optional spending limit for the whole trip, set by the owner.
    @Column(precision = 12, scale = 2)
    private BigDecimal budget;

    private Boolean template = false;

    private Boolean published = true;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (visibility == null) {
            visibility = TripVisibility.PRIVATE;
        }
        if (featured == null) {
            featured = false;
        }
        if (copyCount == null) {
            copyCount = 0;
        }
        if (template == null) {
            template = false;
        }
        if (published == null) {
            published = true;
        }
        createdAt = LocalDateTime.now();
    }

    // a trip ends the day after its endDate; trips without one never end
    public boolean hasEnded() {
        return endDate != null && endDate.isBefore(LocalDate.now());
    }
}
