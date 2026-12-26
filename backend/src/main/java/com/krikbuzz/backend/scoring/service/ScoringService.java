package com.krikbuzz.backend.scoring.service;

import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class ScoringService {

    private final MatchResolver matchResolver;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;

    public ScoringService(
            MatchResolver matchResolver,
            InningsRepository inningsRepository,
            BallRepository ballRepository) {
        this.matchResolver = matchResolver;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
    }

    public static String formatOvers(int legalBalls) {
        return (legalBalls / 6) + "." + (legalBalls % 6);
    }

    public static double calculateRunRate(int totalRuns, int legalBalls) {
        if (legalBalls <= 0) return 0.0;
        return round2((totalRuns * 6.0) / legalBalls);
    }

    public static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    public static String formatBallSymbol(BallEvent b) {
        if (Boolean.TRUE.equals(b.getWicket())) return "W";
        if (b.getExtraType() == ExtraType.WIDE) {
            return b.getExtras() > 1 ? b.getExtras() + "Wd" : "Wd";
        }
        if (b.getExtraType() == ExtraType.NO_BALL) {
            return b.getBatterRuns() > 0 ? (b.getBatterRuns() + "+Nb") : "Nb";
        }
        if (b.getExtraType() == ExtraType.BYE) return b.getExtras() + "B";
        if (b.getExtraType() == ExtraType.LEG_BYE) return b.getExtras() + "Lb";
        return String.valueOf(b.getTotalRuns());
    }

    public static int getMaxOvers(MatchType matchType) {
        return switch (matchType) {
            case T20 -> 20;
            case ODI -> 50;
            case TEST -> 0;
        };
    }

    @Transactional(readOnly = true)
    public MatchScorecardResponse getScorecard(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        return buildScorecard(match);
    }

    @Transactional(readOnly = true)
    public MatchScorecardResponse buildScorecard(CricketMatch match) {
        List<MatchInnings> inningsList = inningsRepository.findByMatch_IdOrderByInningsNumberAsc(match.getId());
        List<InningsScorecard> scorecards = new ArrayList<>();
        int maxOvers = getMaxOvers(match.getMatchType());
        long latestSeq = ballRepository.findMaxSequenceNo(match.getId());

        String strikerName = null;
        String nonStrikerName = null;
        String bowlerName = null;

        for (MatchInnings inn : inningsList) {
            List<BallEvent> balls = ballRepository.findByInnings_IdOrderBySequenceNoAsc(inn.getId());
            if (!balls.isEmpty()) {
                BallEvent last = balls.get(balls.size() - 1);
                strikerName = last.getStriker() != null ? last.getStriker().getFullName() : null;
                nonStrikerName = last.getNonStriker() != null ? last.getNonStriker().getFullName() : null;
                bowlerName = last.getBowler() != null ? last.getBowler().getFullName() : null;
            }
            scorecards.add(buildInningsScorecard(inn, balls, maxOvers));
        }

        double[] probs = estimateWinProbability(match, scorecards, maxOvers);
        int currentInnNum = inningsList.isEmpty() ? 0 : inningsList.get(inningsList.size() - 1).getInningsNumber();

        return new MatchScorecardResponse(
                match.getId(),
                match.getSlug(),
                match.getTitle(),
                match.getMatchType().name(),
                match.getVenue(),
                match.getStatus().name(),
                match.isDemo(),
                match.getTeam1().getName(),
                match.getTeam1().getShortName(),
                match.getTeam2().getName(),
                match.getTeam2().getShortName(),
                match.getWinnerTeam() != null ? match.getWinnerTeam().getName() : null,
                match.getResultSummary(),
                currentInnNum,
                latestSeq,
                strikerName,
                nonStrikerName,
                bowlerName,
                probs[0],
                probs[1],
                "Estimated statistical model based on score, wickets, overs, and target (not a guaranteed outcome).",
                scorecards
        );
    }

    public InningsScorecard buildInningsScorecard(MatchInnings inn, List<BallEvent> balls, int maxOvers) {
        Map<Long, BatterAcc> batters = new LinkedHashMap<>();
        Map<Long, BowlerAcc> bowlers = new LinkedHashMap<>();
        Map<Integer, OverAcc> oversMap = new TreeMap<>();
        List<FallOfWicket> fow = new ArrayList<>();

        int wides = 0, noBalls = 0, byes = 0, legByes = 0;
        int cumRuns = 0, cumWickets = 0, cumLegal = 0;

        for (BallEvent b : balls) {
            int br = b.getBatterRuns();
            int ex = b.getExtras();
            int tot = b.getTotalRuns();
            boolean legal = Boolean.TRUE.equals(b.getLegalDelivery());
            boolean wkt = Boolean.TRUE.equals(b.getWicket());

            cumRuns += tot;
            if (legal) cumLegal++;

            if (b.getExtraType() == ExtraType.WIDE) wides += ex;
            else if (b.getExtraType() == ExtraType.NO_BALL) noBalls += ex;
            else if (b.getExtraType() == ExtraType.BYE) byes += ex;
            else if (b.getExtraType() == ExtraType.LEG_BYE) legByes += ex;

            // Batter accumulation
            if (b.getStriker() != null) {
                BatterAcc ba = batters.computeIfAbsent(
                        b.getStriker().getId(),
                        id -> new BatterAcc(id, b.getStriker().getFullName())
                );
                ba.runs += br;
                if (b.getExtraType() != ExtraType.WIDE) {
                    ba.balls++;
                }
                if (br == 4) ba.fours++;
                if (br == 6) ba.sixes++;
            }
            if (b.getNonStriker() != null) {
                batters.computeIfAbsent(
                        b.getNonStriker().getId(),
                        id -> new BatterAcc(id, b.getNonStriker().getFullName())
                );
            }

            // Bowler accumulation
            if (b.getBowler() != null) {
                BowlerAcc bw = bowlers.computeIfAbsent(
                        b.getBowler().getId(),
                        id -> new BowlerAcc(id, b.getBowler().getFullName())
                );
                if (legal) bw.legalBalls++;
                if (b.getExtraType() != ExtraType.BYE && b.getExtraType() != ExtraType.LEG_BYE) {
                    bw.runsConceded += tot;
                }
                if (b.getExtraType() == ExtraType.WIDE) bw.wides += ex;
                if (b.getExtraType() == ExtraType.NO_BALL) bw.noBalls += ex;
                if (wkt && b.getWicketType() != WicketType.RUN_OUT) {
                    bw.wickets++;
                }
            }

            // Wicket tracking
            if (wkt) {
                cumWickets++;
                String dismissedName = b.getDismissedPlayer() != null
                        ? b.getDismissedPlayer().getFullName()
                        : "Batter";
                String wt = b.getWicketType() != null ? b.getWicketType().name().replace('_', ' ') : "OUT";
                if (b.getDismissedPlayer() != null) {
                    BatterAcc outAcc = batters.computeIfAbsent(
                            b.getDismissedPlayer().getId(),
                            id -> new BatterAcc(id, dismissedName)
                    );
                    outAcc.out = true;
                    outAcc.dismissalText = wt.toLowerCase() + (b.getBowler() != null && b.getWicketType() != WicketType.RUN_OUT
                            ? " b " + b.getBowler().getFullName()
                            : "");
                }
                fow.add(new FallOfWicket(cumWickets, cumRuns, formatOvers(cumLegal), dismissedName, wt));
            }

            // Over-by-over summary
            int ovNum = b.getOverNumber();
            OverAcc ov = oversMap.computeIfAbsent(ovNum, OverAcc::new);
            ov.runs += tot;
            if (wkt) ov.wickets++;
            ov.cumulativeRuns = cumRuns;
            ov.cumulativeLegal = cumLegal;
            ov.bowlerName = b.getBowler() != null ? b.getBowler().getFullName() : "";
            ov.deliveries.add(formatBallSymbol(b));
        }

        List<BattingEntry> battingEntries = batters.values().stream()
                .map(ba -> new BattingEntry(
                        ba.id, ba.name, ba.runs, ba.balls, ba.fours, ba.sixes,
                        ba.balls == 0 ? 0.0 : round2((ba.runs * 100.0) / ba.balls),
                        ba.out,
                        ba.out ? ba.dismissalText : "not out"
                ))
                .toList();

        List<BowlingEntry> bowlingEntries = bowlers.values().stream()
                .map(bw -> new BowlingEntry(
                        bw.id, bw.name, bw.legalBalls, formatOvers(bw.legalBalls),
                        bw.runsConceded, bw.wickets,
                        bw.legalBalls == 0 ? 0.0 : round2((bw.runsConceded * 6.0) / bw.legalBalls),
                        bw.wides, bw.noBalls
                ))
                .toList();

        List<OverSummary> overSummaries = oversMap.values().stream()
                .map(ov -> new OverSummary(
                        ov.overNumber, ov.runs, ov.wickets, ov.cumulativeRuns,
                        calculateRunRate(ov.cumulativeRuns, ov.cumulativeLegal),
                        ov.bowlerName, ov.deliveries
                ))
                .toList();

        List<PhaseBreakdown> phases = buildPhaseBreakdown(overSummaries, maxOvers);

        List<String> recent = balls.stream()
                .skip(Math.max(0, balls.size() - 12))
                .map(ScoringService::formatBallSymbol)
                .toList();

        Integer target = inn.getTargetRuns();
        Integer runsNeeded = null;
        Integer ballsRemaining = null;
        Double rrr = null;
        if (target != null && maxOvers > 0) {
            runsNeeded = Math.max(0, target - inn.getTotalRuns());
            ballsRemaining = Math.max(0, maxOvers * 6 - inn.getLegalBalls());
            rrr = ballsRemaining > 0 ? round2((runsNeeded * 6.0) / ballsRemaining) : 0.0;
        }

        return new InningsScorecard(
                inn.getId(),
                inn.getInningsNumber(),
                inn.getBattingTeam().getId(),
                inn.getBattingTeam().getName(),
                inn.getBattingTeam().getShortName(),
                inn.getBowlingTeam().getId(),
                inn.getBowlingTeam().getName(),
                inn.getBowlingTeam().getShortName(),
                inn.getTotalRuns(),
                inn.getWickets(),
                inn.getLegalBalls(),
                formatOvers(inn.getLegalBalls()),
                calculateRunRate(inn.getTotalRuns(), inn.getLegalBalls()),
                target,
                rrr,
                runsNeeded,
                ballsRemaining,
                inn.getStatus().name(),
                new ExtrasBreakdown(inn.getExtras(), wides, noBalls, byes, legByes),
                battingEntries,
                bowlingEntries,
                overSummaries,
                phases,
                fow,
                recent
        );
    }

    private List<PhaseBreakdown> buildPhaseBreakdown(List<OverSummary> overs, int maxOvers) {
        if (overs.isEmpty()) return List.of();
        if (maxOvers >= 50) {
            return List.of(
                    calcPhase("Powerplay", "1-10", overs, 1, 10),
                    calcPhase("Middle", "11-40", overs, 11, 40),
                    calcPhase("Death", "41-50", overs, 41, 50)
            ).stream().filter(p -> p.runs() > 0 || p.wickets() > 0 || overs.stream().anyMatch(o -> o.overNumber() >= parseStart(p.overRange()))).toList();
        }
        return List.of(
                calcPhase("Powerplay", "1-6", overs, 1, 6),
                calcPhase("Middle", "7-15", overs, 7, 15),
                calcPhase("Death", "16-20", overs, 16, 20)
        ).stream().filter(p -> overs.stream().anyMatch(o -> o.overNumber() >= parseStart(p.overRange()))).toList();
    }

    private PhaseBreakdown calcPhase(String name, String range, List<OverSummary> overs, int start, int end) {
        int runs = 0, wickets = 0, legalBalls = 0;
        for (OverSummary o : overs) {
            if (o.overNumber() >= start && o.overNumber() <= end) {
                runs += o.runs();
                wickets += o.wickets();
                long legalInOver = o.deliveries().stream().filter(d -> !d.endsWith("Wd") && !d.endsWith("Nb")).count();
                legalBalls += (int) legalInOver;
            }
        }
        return new PhaseBreakdown(name, range, runs, wickets, calculateRunRate(runs, Math.max(legalBalls, 0)));
    }

    private int parseStart(String range) {
        return Integer.parseInt(range.split("-")[0]);
    }

    private double[] estimateWinProbability(CricketMatch match, List<InningsScorecard> scorecards, int maxOvers) {
        if (match.getWinnerTeam() != null) {
            boolean t1Won = match.getWinnerTeam().getId().equals(match.getTeam1().getId());
            return t1Won ? new double[]{100.0, 0.0} : new double[]{0.0, 100.0};
        }
        if (scorecards.isEmpty()) return new double[]{50.0, 50.0};

        InningsScorecard latest = scorecards.get(scorecards.size() - 1);
        double battingProb = 50.0;
        if (latest.inningsNumber() >= 2 && latest.targetRuns() != null && maxOvers > 0) {
            int remainingBalls = Math.max(1, maxOvers * 6 - latest.legalBalls());
            int runsNeeded = Math.max(0, latest.targetRuns() - latest.totalRuns());
            int wicketsLeft = Math.max(0, 10 - latest.wickets());
            double rrr = (runsNeeded * 6.0) / remainingBalls;
            double scoreSignal = (9.0 - rrr) * 7.5 + (wicketsLeft - 5) * 4.2;
            battingProb = clamp(50.0 + scoreSignal, 5.0, 95.0);
        } else {
            double crr = latest.runRate();
            double par = maxOvers >= 50 ? 6.0 : 8.5;
            double wicketFactor = (3.0 - latest.wickets()) * 3.5;
            battingProb = clamp(50.0 + (crr - par) * 5.0 + wicketFactor, 15.0, 85.0);
        }

        boolean team1Batting = latest.battingTeamId().equals(match.getTeam1().getId());
        double p1 = round2(team1Batting ? battingProb : (100.0 - battingProb));
        double p2 = round2(100.0 - p1);
        return new double[]{p1, p2};
    }

    private double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static final class BatterAcc {
        final Long id;
        final String name;
        int runs, balls, fours, sixes;
        boolean out;
        String dismissalText = "";
        BatterAcc(Long id, String name) { this.id = id; this.name = name; }
    }

    private static final class BowlerAcc {
        final Long id;
        final String name;
        int legalBalls, runsConceded, wickets, wides, noBalls;
        BowlerAcc(Long id, String name) { this.id = id; this.name = name; }
    }

    private static final class OverAcc {
        final int overNumber;
        int runs, wickets, cumulativeRuns, cumulativeLegal;
        String bowlerName = "";
        final List<String> deliveries = new ArrayList<>();
        OverAcc(int overNumber) { this.overNumber = overNumber; }
    }
}
