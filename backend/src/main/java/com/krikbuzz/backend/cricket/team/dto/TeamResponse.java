
package com.krikbuzz.backend.cricket.team.dto;

import java.time.Instant;

public record TeamResponse(
        Long id,
        String name,
        String shortName,
        String country,
        Instant createdAt
) {
}
