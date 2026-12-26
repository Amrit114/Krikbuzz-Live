
package com.krikbuzz.backend.auth.dto;

import java.time.Instant;

public record UserProfileResponse(
        Long id,
        String displayName,
        String email,
        String role,
        Instant createdAt
) {
}
