package com.example.tripplanner.repository;

import com.example.tripplanner.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByTripIdOrderByCreatedAtDesc(Long tripId);

    Optional<Expense> findByIdAndTripId(
            Long expenseId,
            Long tripId);

    List<Expense> findByPaidByIdOrCreatedById(
            Long paidById,
            Long createdById);

    boolean existsByTripItemId(Long tripItemId);

    List<Expense> findByTripItemId(Long tripItemId);
}