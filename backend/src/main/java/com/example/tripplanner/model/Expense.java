package com.example.tripplanner.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "expenses")
@Getter
@Setter
@NoArgsConstructor
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(optional = false)
    @JoinColumn(name = "paid_by_user_id", nullable = false)
    private UserAccount paidBy;

    @ManyToOne(optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false)
    private UserAccount createdBy;

    @Column(nullable = false)
    private String title;

    // always in AUD so splits and balances add up across currencies
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    // what was actually paid, before converting to AUD.
    // nullable because expenses saved before currencies existed don't have them
    @Column(length = 3)
    private String currency;

    @Column(precision = 14, scale = 2)
    private BigDecimal originalAmount;

    // 1 unit of currency in AUD, locked in when the expense was saved
    @Column(precision = 19, scale = 10)
    private BigDecimal exchangeRate;

    private LocalDate expenseDate;

    @Column(length = 1000)
    private String notes;

    // The itinerary activity this expense was logged from, if any.
    @ManyToOne
    @JoinColumn(name = "trip_item_id")
    private TripItem tripItem;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}