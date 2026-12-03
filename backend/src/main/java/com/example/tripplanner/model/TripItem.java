package com.example.tripplanner.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "trip_items")
@Getter
@Setter
@NoArgsConstructor
public class TripItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String itemType;

    private String location;

    private LocalDate itemDate;

    private LocalTime itemTime;

    /**
     * Optional planned duration for calendar rendering. When a timed activity is
     * created without a duration, the service stores 60 minutes by default.
     */
    private Integer durationMinutes;

    @Column(length = 1000)
    private String notes;

    private BigDecimal estimatedCost;

    @Column(length = 1000)
    private String bookingUrl;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
