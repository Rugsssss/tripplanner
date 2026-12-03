package com.example.tripplanner.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import com.example.tripplanner.repository.FollowRepository;

import com.example.tripplanner.model.Follow;
import com.example.tripplanner.model.UserAccount;

@DataJpaTest 
public class FollowRepositoryTest {

    @Autowired
    private FollowRepository followRepository;
    
    @Autowired 
    private UserAccountRepository userAccountRepository;

    @Test 
    void shouldReturnTrueWhenFollowRelationshipExists() {
        // Test for two users following each other
        UserAccount user1 = new UserAccount();
        user1.setName("Mia");
        user1.setEmail("mia@example.com");
        user1.setPasswordHash("password");

        UserAccount user2 = new UserAccount();
        user2.setName("Reed");
        user2.setEmail("reed@example.com");
        user2.setPasswordHash("password");

        userAccountRepository.save(user1);
        userAccountRepository.save(user2);

        Follow follow = new Follow();
        follow.setFollower(user1);
        follow.setFollowing(user2);
        followRepository.save(follow);

        // create two users
        // create a follow
        // Act - 
        boolean exists =
            followRepository.existsByFollowerIdAndFollowingId(
                    user1.getId(),
                    user2.getId()
            );
        // verify/assert
        assertThat(exists).isTrue();
        
        
    }

    @Test 
    void shouldReturnFalseWhenFollowRelationshipDoesNotExist() {
        // save two users only
        UserAccount user1 = new UserAccount();
        user1.setName("Mia");
        user1.setEmail("mia@example.com");
        user1.setPasswordHash("password");

        UserAccount user2 = new UserAccount();
        user2.setName("Reed");
        user2.setEmail("reed@example.com");
        user2.setPasswordHash("password");

        userAccountRepository.save(user1);
        userAccountRepository.save(user2);

        // Act
        boolean exists = followRepository.existsByFollowerIdAndFollowingId(
            user1.getId(), user2.getId()
        );

        // Assert
        assertThat(exists).isFalse();
    }

    @Test 
    void findByFollowerIdAndFollowingId() {
        // create two users
         // save two users only
         // Assign
        UserAccount user1 = new UserAccount();
        user1.setName("Mia");
        user1.setEmail("mia@example.com");
        user1.setPasswordHash("password");

        UserAccount user2 = new UserAccount();
        user2.setName("Reed");
        user2.setEmail("reed@example.com");
        user2.setPasswordHash("password");

        userAccountRepository.save(user1);
        userAccountRepository.save(user2);

        Follow follow = new Follow();
        follow.setFollower(user1);
        follow.setFollowing(user2);
        followRepository.save(follow);

        
        // Act
        Optional<Follow> result =
            followRepository.findByFollowerIdAndFollowingId(
                    user1.getId(),
                    user2.getId()
            );

        // Assert
        assertThat(result)
            .isPresent();

        assertThat(result.get().getFollower().getId())
                .isEqualTo(user1.getId());
    }

    @Test 
    void countByFollowingId() {

        UserAccount user1 = new UserAccount();
        user1.setName("Mia");
        user1.setEmail("mia@example.com");
        user1.setPasswordHash("password");

        UserAccount user2 = new UserAccount();
        user2.setName("Reed");
        user2.setEmail("reed@example.com");
        user2.setPasswordHash("password");

        UserAccount user3 = new UserAccount();
        user3.setName("Ellis");
        user3.setEmail("ellis@example.com");
        user3.setPasswordHash("password");

        userAccountRepository.save(user1);
        userAccountRepository.save(user2);
        userAccountRepository.save(user3);

        Follow follow1 = new Follow();
        follow1.setFollower(user1);
        follow1.setFollowing(user3);

        Follow follow2 = new Follow();
        follow2.setFollower(user2);
        follow2.setFollowing(user3);

        followRepository.save(follow1);
        followRepository.save(follow2);

        long count =
                followRepository.countByFollowingId(
                        user3.getId());

        assertThat(count)
                .isEqualTo(2);
    }
}
