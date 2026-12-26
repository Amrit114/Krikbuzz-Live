
package com.krikbuzz.backend.cricket.innings.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record InningsRequest(

        @NotNull(message = "Innings number is required")
        @Positive(message = "Innings number must be positive")
        Short inningsNumber,

        @NotNull(message = "Batting team ID is required")
        @Positive(message = "Batting team ID must be positive")
        Long battingTeamId

) {
}
