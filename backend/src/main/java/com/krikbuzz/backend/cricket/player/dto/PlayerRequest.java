
package com.krikbuzz.backend.cricket.player.dto;

import com.krikbuzz.backend.cricket.player.entity.PlayerRole;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record PlayerRequest(

        @NotBlank(message = "Player name is required")
        @Size(max = 120, message = "Player name cannot exceed 120 characters")
        String fullName,

        @NotNull(message = "Player role is required")
        PlayerRole role,

        @Size(max = 50)
        String battingStyle,

        @Size(max = 80)
        String bowlingStyle,

        @NotNull(message = "Team ID is required")
        @Positive(message = "Team ID must be positive")
        Long teamId
) {
}
