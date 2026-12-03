package com.example.tripplanner.repository;

import com.example.tripplanner.model.UserAccount;

import org.junit.jupiter.api.Test;

import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class UserAccountRepositoryTest {

    @Autowired
    private UserAccountRepository repository;

    @Test
    void shouldFindUserByEmailIgnoringCase() {

        // Arrange
        UserAccount user = new UserAccount();

        user.setName("Mia Ross");
        user.setEmail("mia@example.com");
        user.setPasswordHash("password");

        repository.save(user);

        // Act
        Optional<UserAccount> result =
                repository.findByEmailIgnoreCase(
                        "MIA@EXAMPLE.COM"
                );

        // Assert
        assertThat(result)
                .isPresent();

        assertThat(result.get().getEmail())
                .isEqualTo("mia@example.com");
    }

    @Test
    void shouldReturnTrueWhenEmailExists() {

        UserAccount user = new UserAccount();
        user.setName("Mia Ross");
        user.setEmail("mia@example.com");
        user.setPasswordHash("password");

        repository.save(user);

        boolean exists =
                repository.existsByEmailIgnoreCase(
                        "MIA@EXAMPLE.COM");

        assertThat(exists).isTrue();
    }

    @Test
    void shouldReturnFalseWhenEmailDoesNotExist() {

        boolean exists =
                repository.existsByEmailIgnoreCase(
                        "missing@example.com");

        assertThat(exists).isFalse();
    }

    @Test
    void shouldFindUserByName() {
        // Arrange
        UserAccount user = new UserAccount();
        user.setName("Mia");
        user.setEmail("mia@example.com");
        user.setPasswordHash("password");

        repository.save(user);

        List<UserAccount> results =
            repository.searchByNameOrEmail(
                    "mia",
                    Pageable.ofSize(10));

        assertThat(results).hasSize(1);
        assertThat(results.getFirst().getName())
            .isEqualTo("Mia");
    }

    @Test
    void shouldFindUserByEmail() {
        // Arrange
        UserAccount user = new UserAccount();
        user.setName("Mia");
        user.setEmail("mia@example.com");
        user.setPasswordHash("password");

        repository.save(user);

        List<UserAccount> results =
            repository.searchByNameOrEmail(
                    "mia@example.com",
                    Pageable.ofSize(10));

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getEmail())
            .isEqualTo("mia@example.com");
    }

    @Test 
    void shouldReturnAllUsersForBlankQuery() {
         // Arrange
        UserAccount user = new UserAccount();
        user.setName("Mia");
        user.setEmail("mia@example.com");
        user.setPasswordHash("password");

        UserAccount user2 = new UserAccount();
        user2.setName("Reed");
        user2.setEmail("reed@example.com");
        user2.setPasswordHash("password");

        repository.save(user);
        repository.save(user2);

         List<UserAccount> results =
            repository.searchByNameOrEmail(
                    null,
                    Pageable.ofSize(10));
        // Assert
        assertThat(results)
            .hasSize(2);
    }

}