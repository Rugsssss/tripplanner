package com.example.tripplanner.repository;

import com.example.tripplanner.model.ExpenseSplit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseSplitRepository
        extends JpaRepository<ExpenseSplit, Long> {

    List<ExpenseSplit> findByExpenseIdOrderByIdAsc(
            Long expenseId);

    void deleteByExpenseId(Long expenseId);

    void deleteByUserId(Long userId);
}