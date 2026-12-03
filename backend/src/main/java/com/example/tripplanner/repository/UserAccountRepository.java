package com.example.tripplanner.repository;

import com.example.tripplanner.model.UserAccount;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    /**
     * Case-insensitive search across name and email, ordered by name. A blank
     * query returns all users. Used by user discovery (FR-15) and the trip
     * invitation flow (FR-13). The page size caps the result count.
     */
    @Query("""
            SELECT u FROM UserAccount u
            WHERE :query IS NULL OR :query = ''
               OR LOWER(u.name) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))
            ORDER BY u.name ASC
            """)
    List<UserAccount> searchByNameOrEmail(@Param("query") String query, Pageable pageable);
}
