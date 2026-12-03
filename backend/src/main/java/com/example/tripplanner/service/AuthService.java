package com.example.tripplanner.service;

import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.UpdateProfileRequest;
import com.example.tripplanner.dto.UserAccountResponse;
import com.example.tripplanner.exception.EmailAlreadyInUseException;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.model.UserRole;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.tripplanner.dto.LoginRequest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;

import java.util.Locale;

@Service
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final TripService tripService;
    private final FollowRepository followRepository;

    public AuthService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            TripService tripService,
            FollowRepository followRepository) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tripService = tripService;
        this.followRepository = followRepository;
    }

    public Authentication authenticate(LoginRequest request) {

        String normalizedEmail = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        return authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        normalizedEmail,
                        request.password()));
    }

    public UserAccountResponse register(RegisterRequest request) {

        String normalizedEmail = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new EmailAlreadyInUseException(normalizedEmail);
        }

        UserAccount user = new UserAccount();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(UserRole.USER);
        user.setAvatar("initials");

        UserAccount saved = userAccountRepository.save(user);

        return toResponse(saved);
    }

    private UserAccountResponse toResponse(UserAccount user) {
        return new UserAccountResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getAvatar(),
                user.getCreatedAt(),
                UserRole.orDefault(user.getRole()));
    }

    public UserAccountResponse getUserByEmail(String email) {

        UserAccount user = userAccountRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticatedUserNotFoundException(email));

        return toResponse(user);
    }

    public UserAccountResponse updateProfile(
        String email,
        UpdateProfileRequest request) {

    UserAccount user = userAccountRepository
            .findByEmailIgnoreCase(email)
            .orElseThrow(() ->
                    new AuthenticatedUserNotFoundException(email));

        if (request.name() != null &&
                !request.name().isBlank()) {

            user.setName(request.name().trim());
        }

        if (request.email() != null &&
                !request.email().isBlank()) {

            String normalizedEmail = request.email()
                    .trim()
                    .toLowerCase(Locale.ROOT);

            if (!normalizedEmail.equalsIgnoreCase(user.getEmail())
                    && userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                throw new EmailAlreadyInUseException(normalizedEmail);
            }

            user.setEmail(normalizedEmail);
        }

        if (request.avatar() != null) {
            user.setAvatar(request.avatar());
        }

        if (request.password() != null &&
                !request.password().isBlank()) {

            user.setPasswordHash(
                    passwordEncoder.encode(
                            request.password()));
        }

        UserAccount saved =
                userAccountRepository.save(user);

        return toResponse(saved);
    }

    // Everything that references the user has to go first, or the foreign keys
    // stop the user row from being deleted.
    @Transactional
    public void deleteAccount(
        String email) {
        UserAccount user = userAccountRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new AuthenticatedUserNotFoundException(email));

        tripService.removeUserFromAllTrips(user.getId());
        followRepository.deleteByFollowerIdOrFollowingId(user.getId(), user.getId());

        userAccountRepository.delete(user);
    }

}