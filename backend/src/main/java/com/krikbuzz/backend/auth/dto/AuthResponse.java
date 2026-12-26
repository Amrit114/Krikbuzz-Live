
package com.krikbuzz.backend.auth.dto;

public record AuthResponse(
        Long id,
        String displayName,
        String email,
        String role,
        String message
) {
}
