package com.example.tripplanner.service;

import com.example.tripplanner.dto.RegisterRequest;
import com.example.tripplanner.dto.UserAccountResponse;
import com.example.tripplanner.dto.UpdateProfileRequest;
import com.example.tripplanner.exception.AuthenticatedUserNotFoundException;
import com.example.tripplanner.exception.EmailAlreadyInUseException;
import com.example.tripplanner.model.UserAccount;
import com.example.tripplanner.repository.FollowRepository;
import com.example.tripplanner.repository.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.tripplanner.dto.LoginRequest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;


import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

        @Mock
        private UserAccountRepository userAccountRepository;

        @Mock
        private PasswordEncoder passwordEncoder;
        // testing new auithmanager
        @Mock
        private AuthenticationManager authenticationManager;

        @Mock
        private TripService tripService;

        @Mock
        private FollowRepository followRepository;

        @InjectMocks
        private AuthService authService;

        // used copilot to generates tests before testing on swagger to avoid direct db
        // connection
        @Test
        void register_withValidRequest_savesUserAndReturnsResponse() {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "KYLE@example.com",
                                "password123");

                when(userAccountRepository.existsByEmailIgnoreCase("kyle@example.com"))
                                .thenReturn(false);

                when(passwordEncoder.encode("password123"))
                                .thenReturn("hashed-password");

                when(userAccountRepository.save(any(UserAccount.class)))
                                .thenAnswer(invocation -> {
                                        UserAccount user = invocation.getArgument(0);
                                        user.setId(1L);
                                        return user;
                                });

                UserAccountResponse response = authService.register(request);

                assertThat(response.id()).isEqualTo(1L);
                assertThat(response.name()).isEqualTo("Kyle");
                assertThat(response.email()).isEqualTo("kyle@example.com");

                ArgumentCaptor<UserAccount> userCaptor = ArgumentCaptor.forClass(UserAccount.class);

                verify(userAccountRepository).save(userCaptor.capture());

                UserAccount savedUser = userCaptor.getValue();

                assertThat(savedUser.getEmail()).isEqualTo("kyle@example.com");
                assertThat(savedUser.getPasswordHash()).isEqualTo("hashed-password");

                verify(passwordEncoder).encode("password123");
        }

        @Test
        void register_whenEmailAlreadyExists_throwsException() {

                RegisterRequest request = new RegisterRequest(
                                "Kyle",
                                "kyle@example.com",
                                "password123");

                when(userAccountRepository.existsByEmailIgnoreCase("kyle@example.com"))
                                .thenReturn(true);

                assertThatThrownBy(() -> authService.register(request))
                                .isInstanceOf(EmailAlreadyInUseException.class)
                                .hasMessage("Email already in use: kyle@example.com");

                verify(userAccountRepository, never()).save(any());
                verify(passwordEncoder, never()).encode(any());
        }

        @Test
        void authenticate_withValidCredentials_returnsAuthentication() {

                LoginRequest request = new LoginRequest(
                                "KYLE@example.com",
                                "password123");

                Authentication authentication = mock(Authentication.class);

                when(authenticationManager.authenticate(any(
                                UsernamePasswordAuthenticationToken.class))).thenReturn(authentication);

                Authentication result = authService.authenticate(request);

                assertThat(result).isSameAs(authentication);

                ArgumentCaptor<UsernamePasswordAuthenticationToken> captor = ArgumentCaptor.forClass(
                                UsernamePasswordAuthenticationToken.class);

                verify(authenticationManager).authenticate(captor.capture());

                assertThat(captor.getValue().getPrincipal())
                                .isEqualTo("kyle@example.com");

                assertThat(captor.getValue().getCredentials())
                                .isEqualTo("password123");
        }

        @Test
        void getUserByEmail_whenUserExists_returnsResponse() {

                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Kyle");
                user.setEmail("kyle@example.com");

                when(userAccountRepository.findByEmailIgnoreCase(
                                "kyle@example.com")).thenReturn(java.util.Optional.of(user));

                UserAccountResponse response = authService.getUserByEmail("kyle@example.com");

                assertThat(response.id()).isEqualTo(1L);
                assertThat(response.name()).isEqualTo("Kyle");
                assertThat(response.email()).isEqualTo("kyle@example.com");
        }

        @Test
        void getUserByEmail_whenUserDoesNotExist_throwsException() {

                when(userAccountRepository.findByEmailIgnoreCase(
                                "missing@example.com")).thenReturn(java.util.Optional.empty());

                assertThatThrownBy(() -> authService.getUserByEmail("missing@example.com"))
                                .isInstanceOf(
                                                AuthenticatedUserNotFoundException.class);
        }

        // Updating User Profile Tests
        @Test
        void updateProfile_withValidName_updatesName() {
                // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
               
                // create updated request
                UpdateProfileRequest request = new UpdateProfileRequest(
                        "Mia Updated",
                        null,
                        null,
                        null
                );

                when(userAccountRepository.findByEmailIgnoreCase("mia@example.com"))
                .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(response.name())
                        .isEqualTo("Mia Updated");

                assertThat(user.getName())
                        .isEqualTo("Mia Updated");
        }

        @Test
        void updateProfile_withValidName_updatesEmail() {
                // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
                // create updated request
                UpdateProfileRequest request =
                new UpdateProfileRequest(
                        null,
                        "mia-updated@example.com",
                        null,
                        null
                );

                when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(response.email())
                        .isEqualTo("mia-updated@example.com");

                assertThat(user.getEmail())
                        .isEqualTo("mia-updated@example.com");
        }

        @Test
        void updateProfile_withValidName_updatesPassword() {
                // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
                user.setPasswordHash("old-password");
                // create updated request
                UpdateProfileRequest request =
                        new UpdateProfileRequest(
                        null,
                        null,
                        "new-password",
                        null
                        );

                when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(user));

                when(passwordEncoder.encode("new-password"))
                .thenReturn("encoded-password");

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(user.getPasswordHash())
                        .isEqualTo("encoded-password");

                verify(passwordEncoder).encode("new-password");
        }

        @Test
        void updateProfile_withExistingEmail_throwsException() {
                // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");

                // create updated request with existing email
                UpdateProfileRequest request =
                        new UpdateProfileRequest(
                                null,
                                "existing@example.com", // same as existing user
                                null,
                                null
                        );

                when(userAccountRepository.findByEmailIgnoreCase(
                        "mia@example.com"))
                        .thenReturn(Optional.of(user));

                when(userAccountRepository.existsByEmailIgnoreCase(
                        "existing@example.com"))
                        .thenReturn(true);

                // Act & Assert
                assertThatThrownBy(() -> authService.updateProfile(
                        "mia@example.com",
                        request
                )).isInstanceOf(EmailAlreadyInUseException.class);
        }

        @Test
        void updateProfile_withBlankName_keepsExistingName() {
                 // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
               
                // create updated request
                UpdateProfileRequest request = new UpdateProfileRequest(
                        "",
                        null,
                        null,
                        null
                );

                when(userAccountRepository.findByEmailIgnoreCase("mia@example.com"))
                .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(response.name())
                        .isEqualTo("Mia");

                assertThat(user.getName())
                        .isEqualTo("Mia");
        }

        @Test
        void updateProfile_withBlankEmail_keepsExistingEmail() {
                 // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
               
                // create updated request
                UpdateProfileRequest request = new UpdateProfileRequest(
                        null,
                        "",
                        null,
                        null
                );

                when(userAccountRepository.findByEmailIgnoreCase("mia@example.com"))
                .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(response.email())
                        .isEqualTo("mia@example.com");

                assertThat(user.getEmail())
                        .isEqualTo("mia@example.com");
        }

        @Test
        void updateProfile_withBlankPassword_keepsExistingPassword() {
                 // Arrange - create an existing user
                UserAccount user = new UserAccount();
                user.setId(1L);
                user.setName("Mia");
                user.setEmail("mia@example.com");
                user.setPasswordHash("old-password");
                // create updated request
                UpdateProfileRequest request =
                        new UpdateProfileRequest(
                        null,
                        null,
                        "",
                        null
                        );

                when(userAccountRepository.findByEmailIgnoreCase(
                "mia@example.com"))
                .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
                // Act
                UserAccountResponse response =
                authService.updateProfile(
                        "mia@example.com",
                        request
                );
                // Assert
                assertThat(user.getPasswordHash())
                        .isEqualTo("old-password");

                verify(passwordEncoder, never()).encode(anyString());
        }

        @Test
        void updateProfile_trimsName() {

                UserAccount user = new UserAccount();
                user.setName("Mia");
                user.setEmail("mia@example.com");

                UpdateProfileRequest request =
                        new UpdateProfileRequest(
                                "   Mia Ross   ",
                                null,
                                null,
                                null
                        );

                when(userAccountRepository.findByEmailIgnoreCase(
                        "mia@example.com"))
                        .thenReturn(Optional.of(user));

                when(userAccountRepository.save(any(UserAccount.class)))
                        .thenAnswer(invocation -> invocation.getArgument(0));

                authService.updateProfile(
                        "mia@example.com",
                        request
                );

                assertThat(user.getName())
                        .isEqualTo("Mia Ross");
        }

        // Delete User Profile tests
        @Test
        void deleteAccount_withExistingUser_deletesUser() {
                UserAccount user = new UserAccount();
                user.setId(7L);
                user.setEmail("mia@example.com");

                when(userAccountRepository.findByEmailIgnoreCase(
                        "mia@example.com"))
                        .thenReturn(Optional.of(user));

                authService.deleteAccount(
                        "mia@example.com");

                verify(userAccountRepository)
                        .delete(user);
        }

        @Test
        void deleteAccount_removesTripDataAndFollowsBeforeDeletingUser() {
                UserAccount user = new UserAccount();
                user.setId(7L);
                user.setEmail("mia@example.com");

                when(userAccountRepository.findByEmailIgnoreCase(
                        "mia@example.com"))
                        .thenReturn(Optional.of(user));

                authService.deleteAccount(
                        "mia@example.com");

                // The user row goes last, once nothing references it
                InOrder inOrder = inOrder(tripService, followRepository, userAccountRepository);
                inOrder.verify(tripService).removeUserFromAllTrips(7L);
                inOrder.verify(followRepository).deleteByFollowerIdOrFollowingId(7L, 7L);
                inOrder.verify(userAccountRepository).delete(user);
        }

        @Test
        void deleteAccount_withNonExistingUser_throwsException() {
                // Arrange
                when(userAccountRepository.findByEmailIgnoreCase("mia@example.com"))
                        .thenReturn(Optional.empty());

                // Act & Assert
                assertThatThrownBy(() -> authService.deleteAccount("mia@example.com"))
                        // .isInstanceOf(UserNotFoundException.class);
                        .isInstanceOf(AuthenticatedUserNotFoundException.class);

                verifyNoInteractions(tripService, followRepository);
        }

}