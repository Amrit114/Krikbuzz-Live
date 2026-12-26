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

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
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

        if (!user.isEnabled() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }

        return buildTokenResponse(user);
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
                user.getRole().name()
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
                summary
        );
    }
}
