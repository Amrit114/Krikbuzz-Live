
package com.krikbuzz.backend.cricket.match.dto;

import com.krikbuzz.backend.cricket.match.entity.MatchType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record MatchRequest(

        @NotBlank(message = "Match title is required")
        @Size(max = 200)
        String title,

        @NotNull(message = "Match type is required")
        MatchType matchType,

        @NotNull(message = "First team ID is required")
        @Positive
        Long team1Id,

        @NotNull(message = "Second team ID is required")
        @Positive
        Long team2Id,

        @Size(max = 200)
        String venue,

        Instant scheduledAt
) {
}
