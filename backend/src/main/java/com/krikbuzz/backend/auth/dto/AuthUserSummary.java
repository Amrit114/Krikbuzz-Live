package com.krikbuzz.backend.auth.dto;

public record AuthUserSummary(
        Long id,
        String name,
        String displayName,
        String email,
        String role,
        String authProvider,
        boolean mustChangePassword
) {
}
