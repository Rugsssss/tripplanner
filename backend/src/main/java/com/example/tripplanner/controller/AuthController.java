package com.example.tripplanner.controller;

import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.UpdateProfileRequest;
import com.example.tripplanner.dto.UserAccountResponse;
import com.example.tripplanner.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.tripplanner.dto.LoginRequest;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

import org.springframework.security.web.csrf.CsrfToken;

import jakarta.servlet.http.HttpSession;

import java.net.URI;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserAccountResponse> register(
            @Valid @RequestBody RegisterRequest request) {
        UserAccountResponse response = authService.register(request);

        URI location = URI.create("/api/users/" + response.id());

        return ResponseEntity.created(location).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<UserAccountResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        Authentication authentication = authService.authenticate(request);

        SecurityContext securityContext = SecurityContextHolder.createEmptyContext();

        securityContext.setAuthentication(authentication);

        SecurityContextHolder.setContext(securityContext);

        // New session ID on login so an ID handed out before login can't be reused
        if (httpRequest.getSession(false) != null) {
            httpRequest.changeSessionId();
        }

        httpRequest.getSession(true).setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                securityContext);

        UserAccountResponse response = authService.getUserByEmail(authentication.getName());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<UserAccountResponse> me(
            Authentication authentication) {
        UserAccountResponse response = authService.getUserByEmail(authentication.getName());

        return ResponseEntity.ok(response);
    }

    @PutMapping("/me")
    public ResponseEntity<UserAccountResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request,
            HttpServletRequest httpRequest) {

        UserAccountResponse response = authService.updateProfile(
                authentication.getName(),
                request);

        if (!authentication.getName().equalsIgnoreCase(response.email())) {
            Authentication updatedAuthentication =
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                            response.email(),
                            null,
                            authentication.getAuthorities());

            SecurityContext securityContext = SecurityContextHolder.getContext();
            securityContext.setAuthentication(updatedAuthentication);

            httpRequest.getSession(true).setAttribute(
                    HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                    securityContext);
        }

        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            HttpServletRequest request) {
        endSession(request);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteAccount(
            Authentication authentication,
            HttpServletRequest request) {

        authService.deleteAccount(
                authentication.getName());

        // The account no longer exists, so its session shouldn't either
        endSession(request);

        return ResponseEntity.noContent().build();
    }

    private void endSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        SecurityContextHolder.clearContext();
    }

    // Force deferred CSRF token to load so the SPA can read it
    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken csrfToken) {
        csrfToken.getToken();
        return csrfToken;
    }
}