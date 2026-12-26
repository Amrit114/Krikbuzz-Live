package com.krikbuzz.backend.auth.dto;

public record TokenResponse(
        String token,
        String accessToken,
        String tokenType,
        long expiresIn,
        Long userId,
        String displayName,
        String email,
        String role,
        boolean mustChangePassword,
        AuthUserSummary user
) {
}
