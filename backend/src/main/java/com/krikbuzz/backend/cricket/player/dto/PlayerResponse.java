
package com.krikbuzz.backend.cricket.player.dto;

import com.krikbuzz.backend.cricket.player.entity.PlayerRole;

import java.time.Instant;

public record PlayerResponse(
        Long id,
        String fullName,
        PlayerRole role,
        String battingStyle,
        String bowlingStyle,
        Long teamId,
        String teamName,
        String teamShortName,
        Instant createdAt
) {
}
