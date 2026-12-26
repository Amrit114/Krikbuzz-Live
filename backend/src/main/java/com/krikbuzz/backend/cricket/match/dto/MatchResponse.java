package com.krikbuzz.backend.cricket.match.dto;

import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;

import java.time.Instant;

public record MatchResponse(
        Long id,
        String slug,
        String title,
        MatchType matchType,
        Long team1Id,
        String team1Name,
        String team1ShortName,
        Long team2Id,
        String team2Name,
        String team2ShortName,
        String venue,
        Instant scheduledAt,
        MatchStatus status,
        boolean demo,
        Long winnerTeamId,
        String winnerTeamName,
        String resultSummary,
        String provenance,
        Instant createdAt
) {
}
