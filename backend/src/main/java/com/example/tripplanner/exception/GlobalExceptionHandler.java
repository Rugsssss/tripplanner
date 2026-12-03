package com.example.tripplanner.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.http.HttpStatus;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
                Map<String, String> errors = new HashMap<>();
                for (FieldError error : ex.getBindingResult().getFieldErrors()) {
                        errors.put(error.getField(), error.getDefaultMessage());
                }
                return ResponseEntity.badRequest().body(errors);
        }

        @ExceptionHandler(InvalidTripDatesException.class)
        public ResponseEntity<Map<String, String>> handleInvalidDates(InvalidTripDatesException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("endDate", ex.getMessage());
                return ResponseEntity.badRequest().body(error);
        }

        // shortening a trip would strand some of its activities
        @ExceptionHandler(ActivitiesOutsideTripDatesException.class)
        public ResponseEntity<Map<String, String>> handleActivitiesOutsideTripDates(
                        ActivitiesOutsideTripDatesException ex) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("endDate", ex.getMessage()));
        }

        @ExceptionHandler(TripNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleTripNotFound(TripNotFoundException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("trip", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body(error);
        }

        // past trips are read-only
        @ExceptionHandler(TripEndedException.class)
        public ResponseEntity<Map<String, String>> handleTripEnded(TripEndedException ex) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("trip", ex.getMessage()));
        }

        @ExceptionHandler(TripItemNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleTripItemNotFound(
                        TripItemNotFoundException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("tripItem", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body(error);
        }

        @ExceptionHandler(TripAnnouncementNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleTripAnnouncementNotFound(
                        TripAnnouncementNotFoundException ex) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("tripAnnouncement", ex.getMessage()));
        }

        @ExceptionHandler(TripAnnouncementCommentNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleTripAnnouncementCommentNotFound(
                        TripAnnouncementCommentNotFoundException ex) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("comment", ex.getMessage()));
        }

        // keyed by field so the activity form shows it under the date input
        @ExceptionHandler(InvalidTripItemDateException.class)
        public ResponseEntity<Map<String, String>> handleInvalidTripItemDate(
                        InvalidTripItemDateException ex) {
                return ResponseEntity.badRequest()
                                .body(Map.of("itemDate", ex.getMessage()));
        }

        // activity overlaps another one on the same day
        @ExceptionHandler(TripItemConflictException.class)
        public ResponseEntity<Map<String, String>> handleTripItemConflict(
                        TripItemConflictException ex) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("itemTime", ex.getMessage()));
        }

        // duplicate email
        @ExceptionHandler(EmailAlreadyInUseException.class)
        public ResponseEntity<Map<String, String>> handleEmailAlreadyInUse(
                        EmailAlreadyInUseException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("email", ex.getMessage());
                return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }

        // bad request for auth
        @ExceptionHandler(BadCredentialsException.class)
        public ResponseEntity<Map<String, String>> handleBadCredentials(
                        BadCredentialsException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("auth", "Invalid email or password");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(error);
        }

        @ExceptionHandler(AuthenticatedUserNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleAuthenticatedUserNotFound(
                        AuthenticatedUserNotFoundException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("auth", "Authenticated user no longer exists");

                return ResponseEntity
                                .status(HttpStatus.UNAUTHORIZED)
                                .body(error);
        }

        // role exceptions
        @ExceptionHandler(TripMemberAlreadyExistsException.class)
        public ResponseEntity<Map<String, String>> handleTripMemberAlreadyExists(
                        TripMemberAlreadyExistsException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("tripMember", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.CONFLICT)
                                .body(error);
        }


        @ExceptionHandler(TripMemberAccessDeniedException.class)
        public ResponseEntity<Map<String, String>> handleTripMemberAccessDenied(
                        TripMemberAccessDeniedException ex) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("trip", ex.getMessage()));
        }

        @ExceptionHandler(UserNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleUserNotFound(
                        UserNotFoundException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("user", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body(error);
        }

        // trip invitation
        @ExceptionHandler(TripInvitationAlreadyExistsException.class)
        public ResponseEntity<Map<String, String>> handleTripInvitationAlreadyExists(
                        TripInvitationAlreadyExistsException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("invitation", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.CONFLICT)
                                .body(error);
        }

        @ExceptionHandler(TripInvitationNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleTripInvitationNotFound(
                        TripInvitationNotFoundException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("invitation", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body(error);
        }

        @ExceptionHandler(InvalidTripInvitationException.class)
        public ResponseEntity<Map<String, String>> handleInvalidTripInvitation(
                        InvalidTripInvitationException ex) {
                Map<String, String> error = new HashMap<>();
                error.put("invitation", ex.getMessage());

                return ResponseEntity
                                .status(HttpStatus.BAD_REQUEST)
                                .body(error);
        }

        // shared availibitly errors
        @ExceptionHandler(AvailabilityNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleAvailabilityNotFound(
                        AvailabilityNotFoundException ex) {

                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("availability", ex.getMessage()));
        }

        @ExceptionHandler(InvalidAvailabilityException.class)
        public ResponseEntity<Map<String, String>> handleInvalidAvailability(
                        InvalidAvailabilityException ex) {

                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(Map.of("availability", ex.getMessage()));
        }

        @ExceptionHandler(TripMembershipRequiredException.class)
        public ResponseEntity<Map<String, String>> handleTripMembershipRequired(
                        TripMembershipRequiredException ex) {

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("membership", ex.getMessage()));
        }

        @ExceptionHandler(AvailabilityAccessDeniedException.class)
        public ResponseEntity<Map<String, String>> handleAvailabilityAccessDenied(
                        AvailabilityAccessDeniedException ex) {

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("availability", ex.getMessage()));
        }

        // expense errors
        @ExceptionHandler(ExpenseNotFoundException.class)
        public ResponseEntity<Map<String, String>> handleExpenseNotFound(
                        ExpenseNotFoundException ex) {

                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("expense", ex.getMessage()));
        }

        @ExceptionHandler(InvalidExpenseException.class)
        public ResponseEntity<Map<String, String>> handleInvalidExpense(
                        InvalidExpenseException ex) {

                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(Map.of("expense", ex.getMessage()));
        }

        @ExceptionHandler(ExpenseAccessDeniedException.class)
        public ResponseEntity<Map<String, String>> handleExpenseAccessDenied(
                        ExpenseAccessDeniedException ex) {

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("expense", ex.getMessage()));
        }

        // shown in the AI planner panel; the planner is optional, so 503 not 500
        @ExceptionHandler(AiUnavailableException.class)
        public ResponseEntity<Map<String, String>> handleAiUnavailable(
                        AiUnavailableException ex) {

                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                                .body(Map.of("ai", ex.getMessage()));
        }

        @ExceptionHandler(AiRateLimitedException.class)
        public ResponseEntity<Map<String, String>> handleAiRateLimited(
                        AiRateLimitedException ex) {

                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                                .body(Map.of("ai", ex.getMessage()));
        }

        // currency errors, keyed by field so the expense form can show them
        @ExceptionHandler(UnsupportedCurrencyException.class)
        public ResponseEntity<Map<String, String>> handleUnsupportedCurrency(
                        UnsupportedCurrencyException ex) {

                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(Map.of("currency", ex.getMessage()));
        }

        // the rate API is down or timed out
        @ExceptionHandler(ExchangeRateUnavailableException.class)
        public ResponseEntity<Map<String, String>> handleExchangeRateUnavailable(
                        ExchangeRateUnavailableException ex) {

                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                                .body(Map.of("currency", ex.getMessage()));
        }
}
