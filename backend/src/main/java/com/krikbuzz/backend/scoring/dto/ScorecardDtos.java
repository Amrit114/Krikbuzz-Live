package com.krikbuzz.backend.scoring.dto;

import java.util.List;

public final class ScorecardDtos {
    private ScorecardDtos() {}

    public record BattingEntry(
            Long playerId,
            String playerName,
            int runs,
            int balls,
            int fours,
            int sixes,
            double strikeRate,
            boolean out,
            String dismissalText
    ) {}

    public record BowlingEntry(
            Long playerId,
            String playerName,
            int legalBalls,
            String overs,
            int runsConceded,
            int wickets,
            double economy,
            int wides,
            int noBalls
    ) {}

    public record OverSummary(
            int overNumber,
            int runs,
            int wickets,
            int cumulativeRuns,
            double runRate,
            String bowlerName,
            List<String> deliveries
    ) {}

    public record PhaseBreakdown(
            String phase,
            String overRange,
            int runs,
            int wickets,
            double runRate
    ) {}

    public record FallOfWicket(
            int wicketNumber,
            int score,
            String overs,
            String batterName,
            String wicketType
    ) {}

    public record ExtrasBreakdown(
            int total,
            int wides,
            int noBalls,
            int byes,
            int legByes
    ) {}

    public record InningsScorecard(
            Long inningsId,
            int inningsNumber,
            Long battingTeamId,
            String battingTeamName,
            String battingTeamShort,
            Long bowlingTeamId,
            String bowlingTeamName,
            String bowlingTeamShort,
            int totalRuns,
            int wickets,
            int legalBalls,
            String overs,
            double runRate,
            Integer targetRuns,
            Double requiredRunRate,
            Integer runsNeeded,
            Integer ballsRemaining,
            String status,
            ExtrasBreakdown extras,
            List<BattingEntry> batting,
            List<BowlingEntry> bowling,
            List<OverSummary> overSummaries,
            List<PhaseBreakdown> phaseBreakdown,
            List<FallOfWicket> fallOfWickets,
            List<String> recentDeliveries
    ) {}

    public record MatchScorecardResponse(
            Long matchId,
            String slug,
            String title,
            String matchType,
            String venue,
            String status,
            boolean demo,
            String team1Name,
            String team1Short,
            String team2Name,
            String team2Short,
            String winnerTeamName,
            String resultSummary,
            int currentInningsNumber,
            long latestSequenceNo,
            String strikerName,
            String nonStrikerName,
            String bowlerName,
            double estimatedWinProbTeam1,
            double estimatedWinProbTeam2,
            String winProbNote,
            List<InningsScorecard> innings
    ) {}
}
