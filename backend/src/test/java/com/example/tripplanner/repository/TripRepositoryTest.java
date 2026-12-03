package com.example.tripplanner.repository;

import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripVisibility;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

@DataJpaTest
class TripRepositoryTest {

        @Autowired
        private TripRepository repository;

    // 1. Save Trip and verify it is saved correctly
        @Test
        void shouldSaveTrip() {

        // Arrange
        Trip trip = new Trip();
        trip.setName("Japan 2027");
        trip.setDestination("Tokyo, Japan");

        // Act
        Trip saved = repository.save(trip);

        // Assert
        assertThat(saved.getId())
                .isNotNull();
    }

    // 2. Find a Trip by its ID and verify it is found correctly
        @Test
        void shouldFindTripById() {
        Trip trip = new Trip();
        trip.setName("Japan 2027");
        trip.setDestination("Tokyo, Japan");

        Trip saved = repository.save(trip);

        var result = repository.findById(
                        saved.getId());

        assertThat(result)
                .isPresent();

        assertThat(
                result.get().getName())
                .isEqualTo("Japan 2027");
    }

    // 3. Delete a Trip and verify it is deleted correctly
        @Test
        void shouldDeleteTrip() {
                Trip trip = new Trip();
                trip.setName("Japan 2027");
                trip.setDestination("Tokyo, Japan");
                Trip saved =
                        repository.save(trip);

                repository.delete(saved);

                var result =
                        repository.findById(
                                saved.getId());

                assertThat(result)
                        .isEmpty();
        }

    // 4. Filter - Should only return public trips
        @Test
        void shouldReturnOnlyPublicTrips() {

                // Arrange
                Trip publicTrip = new Trip();
                publicTrip.setName("Japan");
                publicTrip.setDestination("Tokyo");
                publicTrip.setVisibility(TripVisibility.PUBLIC);

                Trip privateTrip = new Trip();
                privateTrip.setName("Sydney");
                privateTrip.setDestination("Sydney");
                privateTrip.setVisibility(TripVisibility.PRIVATE);

                repository.save(publicTrip);
                repository.save(privateTrip);

                // Act
                List<Trip> results =
                        repository.findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(
                                TripVisibility.PUBLIC
                        );

                // Assert
                assertThat(results)
                        .hasSize(1);

                assertThat(results.getFirst().getName())
                        .isEqualTo("Japan");
        }

        // 5. Sort - featured tripsshould appear first
        @Test
        void shouldOrderFeaturedTripsFirst() {

                Trip featuredTrip = new Trip();
                featuredTrip.setName("Japan");
                featuredTrip.setDestination("Tokyo");
                featuredTrip.setVisibility(TripVisibility.PUBLIC);
                featuredTrip.setFeatured(true);

                Trip normalTrip = new Trip();
                normalTrip.setName("Sydney");
                normalTrip.setDestination("Sydney");
                normalTrip.setVisibility(TripVisibility.PUBLIC);
                normalTrip.setFeatured(false);

                repository.save(normalTrip);
                repository.save(featuredTrip);

                List<Trip> results =
                        repository.findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(
                                TripVisibility.PUBLIC
                        );

                assertThat(results.getFirst().getName())
                        .isEqualTo("Japan");
        }

    // 6. Empty Results - Higher Copy Count Should Come First
        @Test
        void shouldOrderByCopyCountDescending() {

        Trip popularTrip = new Trip();
        popularTrip.setName("Japan");
        popularTrip.setDestination("Tokyo");
        popularTrip.setVisibility(TripVisibility.PUBLIC);
        popularTrip.setCopyCount(10);

        Trip lessPopularTrip = new Trip();
        lessPopularTrip.setName("Sydney");
        lessPopularTrip.setDestination("Sydney");
        lessPopularTrip.setVisibility(TripVisibility.PUBLIC);
        lessPopularTrip.setCopyCount(3);

        repository.save(lessPopularTrip);
        repository.save(popularTrip);

        List<Trip> results =
                repository.findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(
                        TripVisibility.PUBLIC
                );

        assertThat(results.getFirst().getName())
                .isEqualTo("Japan");
        }

        // Should return empty list
        @Test
        void shouldReturnEmptyListWhenNoPublicTripsExist() {
                Trip privateTrip = new Trip();
                privateTrip.setName("Japan");
                privateTrip.setDestination("Tokyo");
                privateTrip.setVisibility(TripVisibility.PRIVATE);

                repository.save(privateTrip);

                List<Trip> results =
                        repository.findByVisibilityOrderByFeaturedDescCopyCountDescCreatedAtDesc(
                                TripVisibility.PUBLIC
                        );

                assertThat(results).isEmpty();
        }

}