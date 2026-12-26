package com.krikbuzz.backend.analytics.service;

import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.player.entity.Player;
import com.krikbuzz.backend.cricket.player.repository.PlayerRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import com.krikbuzz.backend.scoring.service.ScoringService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class AnalyticsService {

    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final PlayerRepository playerRepository;
    private final ScoringService scoringService;

    public AnalyticsService(
            MatchRepository matchRepository,
            TeamRepository teamRepository,
            PlayerRepository playerRepository,
            ScoringService scoringService) {
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.playerRepository = playerRepository;
        this.scoringService = scoringService;
    }

    public record TeamStatsSummary(
            String teamName,
            String shortName,
            int matchesPlayed,
            int wins,
            int losses,
            double winPct,
            double avgScore,
            double avgWicketsLost,
            int highestTotal,
            List<String> recentForm,
            Map<String, String> venueRecord
    ) {}

    public record TeamComparisonResponse(
            TeamStatsSummary team1,
            TeamStatsSummary team2,
            int headToHeadMatches,
            int team1H2hWins,
            int team2H2hWins,
            String dataNote
    ) {}

    public record PlayerComparisonEntry(
            Long playerId,
            String fullName,
            String teamShort,
            String role,
            int matches,
            int runs,
            int ballsFaced,
            Double battingAverage,
            double strikeRate,
            int highestScore,
            int fifties,
            int hundreds,
            int fours,
            int sixes,
            int wickets,
            int runsConceded,
            int legalBallsBowled,
            String oversBowled,
            Double bowlingAverage,
            double economy,
            Double bowlingStrikeRate,
            List<String> recentScores
    ) {}

    @Transactional(readOnly = true)
    public TeamComparisonResponse compareTeams(String team1Short, String team2Short) {
        Team t1 = findTeam(team1Short);
        Team t2 = findTeam(team2Short);
        List<CricketMatch> completed = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);

        Map<Long, MatchScorecardResponse> scCache = new HashMap<>();
        for (CricketMatch m : completed) {
            scCache.put(m.getId(), scoringService.buildScorecard(m));
        }

        TeamStatsSummary s1 = computeTeamStats(t1, completed, scCache);
        TeamStatsSummary s2 = computeTeamStats(t2, completed, scCache);

        int h2hTotal = 0, h2hT1 = 0, h2hT2 = 0;
        for (CricketMatch m : completed) {
            boolean matchesPair = (m.getTeam1().getId().equals(t1.getId()) && m.getTeam2().getId().equals(t2.getId()))
                    || (m.getTeam1().getId().equals(t2.getId()) && m.getTeam2().getId().equals(t1.getId()));
            if (matchesPair) {
                h2hTotal++;
                if (m.getWinnerTeam() != null) {
                    if (m.getWinnerTeam().getId().equals(t1.getId())) h2hT1++;
                    else if (m.getWinnerTeam().getId().equals(t2.getId())) h2hT2++;
                }
            }
        }

        return new TeamComparisonResponse(
                s1, s2, h2hTotal, h2hT1, h2hT2,
                "Calculated strictly from stored COMPLETED matches in PostgreSQL (including provenance labels on match records)."
        );
    }

    @Transactional(readOnly = true)
    public List<PlayerComparisonEntry> comparePlayers(List<Long> playerIds) {
        if (playerIds == null || playerIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide at least one playerId");
        }
        List<Player> players = playerRepository.findAllById(playerIds);
        if (players.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No players found for the supplied IDs");
        }

        List<CricketMatch> allMatches = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
        List<MatchScorecardResponse> scorecards = allMatches.stream()
                .map(scoringService::buildScorecard)
                .toList();

        List<PlayerComparisonEntry> result = new ArrayList<>();
        for (Player p : players) {
            result.add(computePlayerStats(p, scorecards));
        }
        return result;
    }

    private TeamStatsSummary computeTeamStats(Team team, List<CricketMatch> completed, Map<Long, MatchScorecardResponse> scCache) {
        int played = 0, wins = 0, losses = 0, totalRuns = 0, totalWkts = 0, innCount = 0, highest = 0;
        List<String> form = new ArrayList<>();
        Map<String, int[]> venueWL = new LinkedHashMap<>();

        for (CricketMatch m : completed) {
            boolean inMatch = m.getTeam1().getId().equals(team.getId()) || m.getTeam2().getId().equals(team.getId());
            if (!inMatch) continue;
            played++;

            boolean won = m.getWinnerTeam() != null && m.getWinnerTeam().getId().equals(team.getId());
            boolean lost = m.getWinnerTeam() != null && !won;
            if (won) wins++;
            else if (lost) losses++;
            if (form.size() < 5) form.add(won ? "W" : (lost ? "L" : "T"));

            if (m.getVenue() != null && !m.getVenue().isBlank()) {
                int[] wl = venueWL.computeIfAbsent(m.getVenue(), k -> new int[2]);
                if (won) wl[0]++;
                else if (lost) wl[1]++;
            }

            MatchScorecardResponse sc = scCache.get(m.getId());
            if (sc != null) {
                for (InningsScorecard inn : sc.innings()) {
                    if (inn.battingTeamId().equals(team.getId())) {
                        totalRuns += inn.totalRuns();
                        totalWkts += inn.wickets();
                        innCount++;
                        highest = Math.max(highest, inn.totalRuns());
                    }
                }
            }
        }

        Map<String, String> venueRecord = new LinkedHashMap<>();
        venueWL.forEach((v, wl) -> venueRecord.put(v, wl[0] + "W-" + wl[1] + "L"));

        double winPct = played == 0 ? 0.0 : ScoringService.round2((wins * 100.0) / played);
        double avgScore = innCount == 0 ? 0.0 : ScoringService.round2((double) totalRuns / innCount);
        double avgWkts = innCount == 0 ? 0.0 : ScoringService.round2((double) totalWkts / innCount);

        return new TeamStatsSummary(
                team.getName(), team.getShortName(), played, wins, losses,
                winPct, avgScore, avgWkts, highest, form, venueRecord
        );
    }

    private PlayerComparisonEntry computePlayerStats(Player p, List<MatchScorecardResponse> scorecards) {
        int matches = 0, runs = 0, balls = 0, outs = 0, highest = 0, fifties = 0, hundreds = 0, fours = 0, sixes = 0;
        int wickets = 0, runsConceded = 0, legalBowled = 0;
        List<String> recent = new ArrayList<>();

        for (MatchScorecardResponse sc : scorecards) {
            boolean appeared = false;
            for (InningsScorecard inn : sc.innings()) {
                for (BattingEntry b : inn.batting()) {
                    if (b.playerId().equals(p.getId())) {
                        appeared = true;
                        runs += b.runs();
                        balls += b.balls();
                        fours += b.fours();
                        sixes += b.sixes();
                        if (b.out()) outs++;
                        if (b.runs() > highest) highest = b.runs();
                        if (b.runs() >= 100) hundreds++;
                        else if (b.runs() >= 50) fifties++;
                        if (recent.size() < 5) recent.add(b.runs() + (b.out() ? "" : "*"));
                    }
                }
                for (BowlingEntry bw : inn.bowling()) {
                    if (bw.playerId().equals(p.getId())) {
                        appeared = true;
                        wickets += bw.wickets();
                        runsConceded += bw.runsConceded();
                        legalBowled += bw.legalBalls();
                    }
                }
            }
            if (appeared) matches++;
        }

        Double batAvg = outs == 0 ? (runs > 0 ? (double) runs : null) : ScoringService.round2((double) runs / outs);
        double sr = balls == 0 ? 0.0 : ScoringService.round2((runs * 100.0) / balls);
        Double bowlAvg = wickets == 0 ? null : ScoringService.round2((double) runsConceded / wickets);
        double econ = legalBowled == 0 ? 0.0 : ScoringService.round2((runsConceded * 6.0) / legalBowled);
        Double bowlSr = wickets == 0 ? null : ScoringService.round2((double) legalBowled / wickets);

        return new PlayerComparisonEntry(
                p.getId(), p.getFullName(),
                p.getTeam() != null ? p.getTeam().getShortName() : "N/A",
                p.getRole() != null ? p.getRole().name() : "PLAYER",
                matches, runs, balls, batAvg, sr, highest, fifties, hundreds, fours, sixes,
                wickets, runsConceded, legalBowled, ScoringService.formatOvers(legalBowled),
                bowlAvg, econ, bowlSr, recent
        );
    }

    private Team findTeam(String shortName) {
        return teamRepository.findAll().stream()
                .filter(t -> t.getShortName().equalsIgnoreCase(shortName.trim()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found: " + shortName));
    }
}
