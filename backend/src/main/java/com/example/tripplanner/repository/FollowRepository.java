package com.example.tripplanner.repository;

import com.example.tripplanner.model.Follow;
import com.example.tripplanner.model.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    List<Follow> findByFollowerIdOrderByCreatedAtDesc(Long followerId);

    Optional<Follow> findByFollowerIdAndFollowingId(Long followerId, Long followingId);

    boolean existsByFollowerIdAndFollowingId(Long followerId, Long followingId);

    void deleteByFollowerIdAndFollowingId(Long followerId, Long followingId);

    void deleteByFollowerIdOrFollowingId(Long followerId, Long followingId);

    default List<UserAccount> findFollowedUsers(Long followerId) {
        return findByFollowerIdOrderByCreatedAtDesc(followerId)
                .stream()
                .map(Follow::getFollowing)
                .toList();
    }

    List<Follow> findByFollowingIdOrderByCreatedAtDesc(Long followingId);

    long countByFollowerId(Long followerId);

    long countByFollowingId(Long followingId);

    default List<UserAccount> findFollowers(Long followingId) {
        return findByFollowingIdOrderByCreatedAtDesc(followingId)
                .stream()
                .map(Follow::getFollower)
                .toList();
    }
}
