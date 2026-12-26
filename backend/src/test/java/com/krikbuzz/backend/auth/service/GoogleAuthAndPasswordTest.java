package com.krikbuzz.backend.auth.service;

import com.krikbuzz.backend.user.entity.Role;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;

class GoogleAuthAndPasswordTest {

    private static final String TEST_CLIENT_ID = "123456-test.apps.googleusercontent.com";

    private Jwt buildJwt(String issuer, List<String> audience, Boolean emailVerified, String sub, String email, String name) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("iss", issuer);
        if (audience != null) claims.put("aud", audience);
        if (emailVerified != null) claims.put("email_verified", emailVerified);
        if (sub != null) claims.put("sub", sub);
        if (email != null) claims.put("email", email);
        if (name != null) claims.put("name", name);
        return new Jwt("header.payload.sig", Instant.now().minusSeconds(5), Instant.now().plusSeconds(300),
                Map.of("alg", "RS256"), claims);
    }

    private InMemoryUsers createUserStore() {
        return new InMemoryUsers();
    }

    private AuthService createAuthService(InMemoryUsers store, GoogleTokenVerifierService verifier) {
        JwtService jwtService = new JwtService(null, 3600_000L) {
            @Override
            public String generateToken(User user) {
                return "test-jwt-" + user.getId() + "-" + user.getRole().name();
            }
        };
        return new AuthService(store.repo, new BCryptPasswordEncoder(4), jwtService, verifier);
    }

    @Test
    void rejectsMissingClientIdAndBlankAndInvalidTokens() {
        GoogleTokenVerifierService unconfigured = new GoogleTokenVerifierService("", (JwtDecoder) token -> null);
        ResponseStatusException ex1 = assertThrows(ResponseStatusException.class, () -> unconfigured.verify("abc"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex1.getStatusCode());

        GoogleTokenVerifierService configured = new GoogleTokenVerifierService(TEST_CLIENT_ID, (JwtDecoder) token -> {
            throw new JwtException("bad signature");
        });
        ResponseStatusException ex2 = assertThrows(ResponseStatusException.class, () -> configured.verify("   "));
        assertEquals(HttpStatus.BAD_REQUEST, ex2.getStatusCode());

        ResponseStatusException ex3 = assertThrows(ResponseStatusException.class, () -> configured.verify("invalid.jwt"));
        assertEquals(HttpStatus.UNAUTHORIZED, ex3.getStatusCode());
    }

    @Test
    void enforcesIssuerAudienceAndEmailVerifiedClaims() {
        GoogleTokenVerifierService badIss = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://evil.example", List.of(TEST_CLIENT_ID), true, "sub-1", "a@b.com", "A"));
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class, () -> badIss.verify("t")).getStatusCode());

        GoogleTokenVerifierService badAud = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://accounts.google.com", List.of("other-client"), true, "sub-1", "a@b.com", "A"));
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class, () -> badAud.verify("t")).getStatusCode());

        GoogleTokenVerifierService unverified = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://accounts.google.com", List.of(TEST_CLIENT_ID), false, "sub-1", "a@b.com", "A"));
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class, () -> unverified.verify("t")).getStatusCode());

        GoogleTokenVerifierService valid = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://accounts.google.com", List.of(TEST_CLIENT_ID), true, "sub-ok", "Fan@Example.com", "Test Fan"));
        var verified = valid.verify("t");
        assertEquals("sub-ok", verified.subject());
        assertEquals("fan@example.com", verified.email());
        assertEquals("Test Fan", verified.displayName());
    }

    @Test
    void googleLoginAlwaysCreatesFanAndRefusesSilentLocalCollision() {
        InMemoryUsers store = createUserStore();
        BCryptPasswordEncoder enc = new BCryptPasswordEncoder(4);

        User existingAdmin = new User();
        existingAdmin.setDisplayName("Owner");
        existingAdmin.setEmail("owner@example.com");
        existingAdmin.setPasswordHash(enc.encode("InitialStrongPass!123"));
        existingAdmin.setRole(Role.ADMIN);
        existingAdmin.setAuthProvider("LOCAL");
        existingAdmin.setMustChangePassword(true);
        existingAdmin.setEnabled(true);
        store.save(existingAdmin);

        // Collision with existing LOCAL ADMIN account must fail with 409 (no silent linking, no escalation)
        GoogleTokenVerifierService colliding = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://accounts.google.com", List.of(TEST_CLIENT_ID), true, "sub-99", "owner@example.com", "Owner"));
        ResponseStatusException conflict = assertThrows(ResponseStatusException.class,
                () -> createAuthService(store, colliding).loginWithGoogle("tok"));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());

        // New Google user strictly gets Role.FAN
        GoogleTokenVerifierService fresh = new GoogleTokenVerifierService(TEST_CLIENT_ID,
                token -> buildJwt("https://accounts.google.com", List.of(TEST_CLIENT_ID), true, "sub-fan", "newfan@example.com", "New Fan"));
        var res = createAuthService(store, fresh).loginWithGoogle("tok");
        assertEquals("FAN", res.role());
        assertEquals("GOOGLE", res.user().authProvider());
        assertFalse(res.mustChangePassword());
    }

    @Test
    void changePasswordClearsMustChangePasswordAndValidatesRules() {
        InMemoryUsers store = createUserStore();
        BCryptPasswordEncoder enc = new BCryptPasswordEncoder(4);
        GoogleTokenVerifierService verifier = new GoogleTokenVerifierService("", (JwtDecoder) token -> null);
        AuthService auth = createAuthService(store, verifier);

        User admin = new User();
        admin.setDisplayName("Admin");
        admin.setEmail("admin@example.com");
        admin.setPasswordHash(enc.encode("OldBootstrapPass#1"));
        admin.setRole(Role.ADMIN);
        admin.setAuthProvider("LOCAL");
        admin.setMustChangePassword(true);
        admin.setEnabled(true);
        admin = store.save(admin);

        Long adminId = admin.getId();
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class,
                () -> auth.changePassword(adminId, "WrongPass123!", "NewStrongPass#2")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> auth.changePassword(adminId, "OldBootstrapPass#1", "short")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> auth.changePassword(adminId, "OldBootstrapPass#1", "OldBootstrapPass#1")).getStatusCode());

        var rotated = auth.changePassword(adminId, "OldBootstrapPass#1", "BrandNewStrongPass#9");
        assertFalse(rotated.mustChangePassword());
        assertTrue(enc.matches("BrandNewStrongPass#9", store.byId.get(adminId).getPasswordHash()));
        assertFalse(store.byId.get(adminId).isMustChangePassword());
    }

    private static final class InMemoryUsers {
        private final AtomicLong seq = new AtomicLong(1);
        private final Map<Long, User> byId = new HashMap<>();
        private final UserRepository repo;

        private InMemoryUsers() {
            this.repo = (UserRepository) Proxy.newProxyInstance(
                    UserRepository.class.getClassLoader(),
                    new Class<?>[]{UserRepository.class},
                    (proxy, method, args) -> switch (method.getName()) {
                        case "save" -> save((User) args[0]);
                        case "findById" -> Optional.ofNullable(byId.get(args[0]));
                        case "findByEmail" -> byId.values().stream()
                                .filter(u -> u.getEmail().equals(args[0])).findFirst();
                        case "existsByEmail" -> byId.values().stream()
                                .anyMatch(u -> u.getEmail().equals(args[0]));
                        case "findByGoogleSubject" -> byId.values().stream()
                                .filter(u -> args[0] != null && args[0].equals(u.getGoogleSubject())).findFirst();
                        default -> null;
                    }
            );
        }

        private User save(User u) {
            if (u.getId() == null) u.setId(seq.getAndIncrement());
            byId.put(u.getId(), u);
            return u;
        }
    }
}
