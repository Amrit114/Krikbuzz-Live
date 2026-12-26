package com.krikbuzz.backend.auth.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

/**
 * Cryptographically verifies Google Identity Services (OIDC) ID tokens
 * using Google's rotating public JWKS keys (RS256).
 * Validates: signature, issuer, audience (GOOGLE_CLIENT_ID), expiration, and email_verified=true.
 */
@Service
public class GoogleTokenVerifierService {

    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );

    private final String clientId;
    private final String jwkSetUri;
    private volatile JwtDecoder cachedDecoder;

    @Autowired
    public GoogleTokenVerifierService(
            @Value("${app.google.client-id:}") String clientId,
            @Value("${app.google.jwk-set-uri:https://www.googleapis.com/oauth2/v3/certs}") String jwkSetUri) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.jwkSetUri = jwkSetUri;
    }

    GoogleTokenVerifierService(String clientId, JwtDecoder testDecoder) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.jwkSetUri = "";
        this.cachedDecoder = testDecoder;
    }

    public boolean isConfigured() {
        return !clientId.isBlank();
    }

    public VerifiedGoogleUser verify(String idToken) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google Sign-In is not configured on this server (GOOGLE_CLIENT_ID missing)."
            );
        }
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google ID token is required.");
        }

        Jwt jwt;
        try {
            jwt = getDecoder().decode(idToken.trim());
        } catch (JwtException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired Google ID token.");
        }

        String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : "";
        if (!VALID_ISSUERS.contains(issuer)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token issuer.");
        }

        List<String> audiences = jwt.getAudience();
        if (audiences == null || !audiences.contains(clientId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token audience does not match this application.");
        }

        Boolean emailVerified = jwt.getClaim("email_verified");
        if (!Boolean.TRUE.equals(emailVerified)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google email address must be verified.");
        }

        String sub = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        String name = jwt.getClaimAsString("name");

        if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token missing required identity claims.");
        }

        String displayName = (name != null && !name.isBlank()) ? name.trim() : email.split("@")[0];
        if (displayName.length() > 100) displayName = displayName.substring(0, 100);

        return new VerifiedGoogleUser(sub.trim(), email.trim().toLowerCase(), displayName);
    }

    private JwtDecoder getDecoder() {
        if (cachedDecoder == null) {
            synchronized (this) {
                if (cachedDecoder == null) {
                    cachedDecoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
                }
            }
        }
        return cachedDecoder;
    }

    public record VerifiedGoogleUser(String subject, String email, String displayName) {}
}
