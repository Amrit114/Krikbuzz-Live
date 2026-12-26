package com.krikbuzz.backend.auth.service;

import com.krikbuzz.backend.auth.dto.*;
import com.krikbuzz.backend.user.entity.Role;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleTokenVerifierService googleVerifier;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            GoogleTokenVerifierService googleVerifier) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.googleVerifier = googleVerifier;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User savedUser = createFanUser(request.displayName(), request.email(), request.password());
        return new AuthResponse(
                savedUser.getId(),
                savedUser.getDisplayName(),
                savedUser.getEmail(),
                savedUser.getRole().name(),
                "Registration successful"
        );
    }

    @Transactional
    public TokenResponse signup(SignupRequest request) {
        String name = request.resolvedName();
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name is required");
        }
        User savedUser = createFanUser(name, request.email(), request.password());
        return buildTokenResponse(savedUser);
    }

    public TokenResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!"LOCAL".equals(user.getAuthProvider())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This account uses Google Sign-In. Please click Continue with Google."
            );
        }

        if (!user.isEnabled() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        return buildTokenResponse(user);
    }

    @Transactional
    public TokenResponse loginWithGoogle(String idToken) {
        var verified = googleVerifier.verify(idToken);

        // 1. Existing account matched strictly by verified Google subject identifier
        Optional<User> bySub = userRepository.findByGoogleSubject(verified.subject());
        if (bySub.isPresent()) {
            User existing = bySub.get();
            if (!existing.isEnabled()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is disabled.");
            }
            return buildTokenResponse(existing);
        }

        // 2. Refuse silent auto-linking of an existing LOCAL password account
        Optional<User> byEmail = userRepository.findByEmail(verified.email());
        if (byEmail.isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists using password login. Please sign in with your email and password."
            );
        }

        // 3. Create new FAN account (Google Sign-In NEVER grants ADMIN)
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String unusablePassword = Base64.getEncoder().encodeToString(randomBytes);

        User created = new User();
        created.setDisplayName(verified.displayName());
        created.setEmail(verified.email());
        created.setPasswordHash(passwordEncoder.encode(unusablePassword));
        created.setRole(Role.FAN);
        created.setGoogleSubject(verified.subject());
        created.setAuthProvider("GOOGLE");
        created.setEmailVerified(true);
        created.setMustChangePassword(false);
        created.setEnabled(true);

        return buildTokenResponse(userRepository.save(created));
    }

    @Transactional
    public TokenResponse changePassword(Long userId, String currentPassword, String newPassword) {
        if (newPassword == null || newPassword.length() < 10 || newPassword.length() > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must contain 10 to 72 characters."
            );
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (!"LOCAL".equals(user.getAuthProvider())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Google Sign-In accounts manage their password directly with Google."
            );
        }
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Current password is incorrect.");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must differ from current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        return buildTokenResponse(userRepository.save(user));
    }

    private User createFanUser(String displayName, String rawEmail, String password) {
        String email = rawEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        User user = new User();
        user.setDisplayName(displayName.trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(Role.FAN);
        user.setAuthProvider("LOCAL");
        user.setEmailVerified(false);
        user.setMustChangePassword(false);
        user.setEnabled(true);
        return userRepository.save(user);
    }

    private TokenResponse buildTokenResponse(User user) {
        String token = jwtService.generateToken(user);
        AuthUserSummary summary = new AuthUserSummary(
                user.getId(),
                user.getDisplayName(),
                user.getDisplayName(),
                user.getEmail(),
                user.getRole().name(),
                user.getAuthProvider(),
                user.isMustChangePassword()
        );
        return new TokenResponse(
                token,
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getRole().name(),
                user.isMustChangePassword(),
                summary
        );
    }
}
