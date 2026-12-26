package com.krikbuzz.backend.prediction.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.Map;

public final class PredictionDtos {
    private PredictionDtos() {}

    public record PredictionRequest(
            @NotBlank(message = "Prediction bucket is required (0-5, 6-10, or 11+)")
            String bucket,
            Integer innings,
            Integer over
    ) {}

    public record PredictionResponse(
            Long id,
            Long userId,
            Long matchId,
            String matchSlug,
            int innings,
            int over,
            String bucket,
            Integer actualRuns,
            Integer points,
            String status,
            Instant createdAt,
            Instant scoredAt
    ) {}

    public record PredictionStateResponse(
            String matchSlug,
            Long matchId,
            int currentInnings,
            int currentOver,
            int openForOver,
            int legalBallsInCurrentOver,
            int estimatedSecondsUntilLock,
            boolean openOverAccepting,
            String currentOverLockStatus,
            Map<String, Long> openOverDistribution
    ) {}

    public record LeaderboardEntry(
            int rank,
            Long userId,
            String displayName,
            int totalPoints,
            int predictionsCount,
            int exactHits,
            int adjacentHits,
            int misses,
            int pendingCount,
            double accuracyPct
    ) {}
}
