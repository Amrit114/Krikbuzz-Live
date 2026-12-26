
package com.krikbuzz.backend.cricket.match.dto;

import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import jakarta.validation.constraints.NotNull;

public record MatchStatusRequest(

        @NotNull(message = "Match status is required")
        MatchStatus status
) {
}
