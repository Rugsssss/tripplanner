package com.example.tripplanner.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.tripplanner.model.TripMember;
import com.example.tripplanner.model.TripMemberRole;

public interface TripMemberRepository extends JpaRepository<TripMember, Long> {

    List<TripMember> findByTripIdOrderByJoinedAtAsc(Long tripId);

    List<TripMember> findByUserIdOrderByJoinedAtDesc(Long userId);

    boolean existsByTripIdAndUserId(Long tripId, Long userId);

    Optional<TripMember> findByTripIdAndUserId(Long tripId, Long userId);

    List<TripMember> findByUserIdInAndRoleOrderByJoinedAtDesc(
            Collection<Long> userIds, TripMemberRole role);

    List<TripMember> findByUserIdAndRole(Long userId, TripMemberRole role);

    void deleteByUserId(Long userId);
}
