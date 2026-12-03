package com.example.tripplanner.service;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.example.tripplanner.dto.PublicTripPreview;
import com.example.tripplanner.dto.UserSummaryResponse;
import com.example.tripplanner.dto.PublicProfileResponse;
import com.example.tripplanner.exception.UserNotFoundException;
import com.example.tripplanner.model.TripMemberRole;
import com.example.tripplanner.model.TripVisibility;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.TripMemberRepository;
import com.example.tripplanner.repository.UserAccountRepository;


@Service
public class UserService {

    private static final int DEFAULT_LIMIT = 20;
    private static final int MAX_LIMIT = 50;

    private final UserAccountRepository userAccountRepository;
    private final FollowRepository followRepository;
    private final TripMemberRepository tripMemberRepository;

    public UserService(
            UserAccountRepository userAccountRepository,
            FollowRepository followRepository,
            TripMemberRepository tripMemberRepository) {
        this.userAccountRepository = userAccountRepository;
        this.followRepository = followRepository;
        this.tripMemberRepository = tripMemberRepository;
    }

  
    public List<UserSummaryResponse> searchUsers(String query, Integer limit, String requesterEmail) {
        String normalised = (query == null) ? "" : query.trim();
        PageRequest page = PageRequest.of(0, clampLimit(limit));

        List<UserAccount> matches =
                userAccountRepository.searchByNameOrEmail(normalised, page);

        return matches.stream()
                .filter(user -> requesterEmail == null
                        || !requesterEmail.equalsIgnoreCase(user.getEmail()))
                .map(UserSummaryResponse::from)
                .toList();
    }

    public UserSummaryResponse getUser(Long id) {
        UserAccount user = userAccountRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        return UserSummaryResponse.from(user);
    }

    public PublicProfileResponse getPublicProfile(Long id) {
        UserAccount user = userAccountRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        return new PublicProfileResponse(
                user.getId(),
                user.getName(),
                user.getAvatar(),
                user.getCreatedAt(),
                followRepository.countByFollowingId(id),
                followRepository.countByFollowerId(id),
                tripMemberRepository.findByUserIdAndRole(id, TripMemberRole.OWNER)
                        .stream()
                        .map(membership -> membership.getTrip())
                        .filter(trip -> TripVisibility.orDefault(trip.getVisibility())
                                == TripVisibility.PUBLIC)
                        .filter(trip -> !Boolean.TRUE.equals(trip.getTemplate()))
                        .map(trip -> new PublicTripPreview(
                                trip.getId(),
                                trip.getName(),
                                trip.getDestination(),
                                trip.getStartDate(),
                                trip.getEndDate(),
                                trip.getDescription(),
                                trip.getCoverImageUrl(),
                                trip.getCopyCount() == null ? 0 : trip.getCopyCount()))
                        .toList());
    }

    private int clampLimit(Integer limit) {
        if (limit == null || limit <= 0) {
            return DEFAULT_LIMIT;
        }
        return Math.min(limit, MAX_LIMIT);
    }
}
