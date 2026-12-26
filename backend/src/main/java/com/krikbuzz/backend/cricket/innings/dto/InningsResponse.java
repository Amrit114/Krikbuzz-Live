
package com.krikbuzz.backend.cricket.innings.dto;

import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;

import java.time.Instant;

public record InningsResponse(
        Long id,
        Long matchId,
        Short inningsNumber,
        Long battingTeamId,
        String battingTeamName,
        Long bowlingTeamId,
        String bowlingTeamName,
        Integer totalRuns,
        Integer wickets,
        Integer legalBalls,
        String overs,
        Double runRate,
        Integer extras,
        InningsStatus status,
        Instant createdAt
) {
}
