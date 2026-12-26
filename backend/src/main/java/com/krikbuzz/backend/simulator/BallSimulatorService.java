package com.krikbuzz.backend.simulator;

import com.krikbuzz.backend.ai.review.AiReviewHistoryService;
import com.krikbuzz.backend.ai.summary.MatchSummaryService;
import com.krikbuzz.backend.cricket.ball.dto.BallRequest;
import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.ball.service.BallService;
import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.cricket.player.entity.Player;
import com.krikbuzz.backend.cricket.player.repository.PlayerRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.websocket.service.OutboxPublisherService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class BallSimulatorService {

    private static final Logger log = LoggerFactory.getLogger(BallSimulatorService.class);

    private final MatchRepository matchRepository;
    private final MatchResolver matchResolver;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final PlayerRepository playerRepository;
    private final BallService ballService;
    private final MatchSummaryService summaryService;
    private final AiReviewHistoryService reviewService;
    private final OutboxPublisherService outboxPublisher;

    private final Random random = new Random();
    private final String demoSlug;
    private final long intervalMs;
    private final AtomicBoolean running;
    private final AtomicBoolean tickInFlight = new AtomicBoolean(false);
    private final AtomicLong totalSimulatedBalls = new AtomicLong(0);
    private final AtomicReference<Instant> lastTickAt = new AtomicReference<>(null);
    private final AtomicReference<String> lastOutcome = new AtomicReference<>("Initialized");

    public BallSimulatorService(
            MatchRepository matchRepository,
            MatchResolver matchResolver,
            InningsRepository inningsRepository,
            BallRepository ballRepository,
            PlayerRepository playerRepository,
            BallService ballService,
            MatchSummaryService summaryService,
            AiReviewHistoryService reviewService,
            OutboxPublisherService outboxPublisher,
            @Value("${app.simulator.demo-slug:demo}") String demoSlug,
            @Value("${app.simulator.interval-ms:3000}") long intervalMs,
            @Value("${app.simulator.auto-start:true}") boolean autoStart) {
        this.matchRepository = matchRepository;
        this.matchResolver = matchResolver;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.playerRepository = playerRepository;
        this.ballService = ballService;
        this.summaryService = summaryService;
        this.reviewService = reviewService;
        this.outboxPublisher = outboxPublisher;
        this.demoSlug = demoSlug;
        this.intervalMs = intervalMs;
        this.running = new AtomicBoolean(autoStart);
    }

    public Map<String, Object> start(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        if (match.getStatus() == MatchStatus.SCHEDULED) {
            match.setStatus(MatchStatus.LIVE);
            matchRepository.save(match);
        }
        running.set(true);
        // Immediately fire one tick if idle so admin click feels instantaneous
        if (tickInFlight.compareAndSet(false, true)) {
            try {
                simulateOneDelivery(match.getId());
            } finally {
                tickInFlight.set(false);
            }
        }
        return status();
    }

    public Map<String, Object> stop() {
        running.set(false);
        return status();
    }

    @Transactional
    public Map<String, Object> resetDemo(String matchKey) {
        CricketMatch existing = matchResolver.resolve(matchKey);
        String targetSlug = existing.isDemo() ? existing.getSlug() : demoSlug;

        // Archive existing record safely so historical data & sequence logs are never silently destroyed
        existing.setSlug("demo-reset-" + existing.getId() + "-" + (System.currentTimeMillis() / 1000));
        existing.setDemo(false);
        existing.setStatus(MatchStatus.COMPLETED);
        if (existing.getResultSummary() == null || existing.getResultSummary().isBlank()) {
            existing.setResultSummary("Archived on admin simulator reset");
        }
        matchRepository.save(existing);

        CricketMatch fresh = new CricketMatch();
        fresh.setSlug(targetSlug);
        fresh.setTitle(existing.getTeam1().getShortName() + " vs " + existing.getTeam2().getShortName() + " — Live Demo T20");
        fresh.setMatchType(existing.getMatchType());
        fresh.setTeam1(existing.getTeam1());
        fresh.setTeam2(existing.getTeam2());
        fresh.setVenue(existing.getVenue());
        fresh.setScheduledAt(Instant.now());
        fresh.setStatus(MatchStatus.LIVE);
        fresh.setDemo(true);
        fresh.setProvenance("SIMULATED_DEMO");
        CricketMatch savedFresh = matchRepository.save(fresh);

        createInnings(savedFresh, (short) 1, savedFresh.getTeam1(), savedFresh.getTeam2(), null);
        totalSimulatedBalls.set(0);
        lastOutcome.set("Reset complete — fresh live demo innings initialized");

        Map<String, Object> s = status();
        s.put("newMatchId", savedFresh.getId());
        s.put("archivedMatchSlug", existing.getSlug());
        return s;
    }

    public Map<String, Object> status() {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("running", running.get());
        s.put("demoSlug", demoSlug);
        s.put("intervalMs", intervalMs);
        s.put("totalSimulatedBalls", totalSimulatedBalls.get());
        s.put("lastTickAt", lastTickAt.get() != null ? lastTickAt.get().toString() : null);
        s.put("lastOutcome", lastOutcome.get());
        return s;
    }

    @Scheduled(fixedDelayString = "${app.simulator.interval-ms:3000}", initialDelay = 4000)
    public void scheduledTick() {
        if (!running.get()) return;
        if (!tickInFlight.compareAndSet(false, true)) return;
        try {
            matchRepository.findBySlug(demoSlug).ifPresent(match -> {
                if (match.getStatus() == MatchStatus.LIVE) {
                    simulateOneDelivery(match.getId());
                }
            });
        } catch (Exception ex) {
            log.warn("Simulator tick failed: {}", ex.getMessage());
        } finally {
            tickInFlight.set(false);
        }
    }

    @Transactional
    public void simulateOneDelivery(Long matchId) {
        CricketMatch match = matchRepository.findById(matchId).orElse(null);
        if (match == null || match.getStatus() != MatchStatus.LIVE) return;

        List<MatchInnings> inningsList = inningsRepository.findByMatch_IdOrderByInningsNumberAsc(matchId);
        MatchInnings current;

        if (inningsList.isEmpty()) {
            current = createInnings(match, (short) 1, match.getTeam1(), match.getTeam2(), null);
        } else {
            current = inningsList.get(inningsList.size() - 1);
            if (current.getStatus() != InningsStatus.IN_PROGRESS) {
                if (!current.isSummaryGenerated()) {
                    summaryService.generateInningsSummary(match, current.getInningsNumber());
                    current.setSummaryGenerated(true);
                    inningsRepository.save(current);
                    broadcastLifecycleEvent(match, "innings_completed", current.getInningsNumber());
                }

                if (current.getInningsNumber() == 1) {
                    // Start Innings 2 chasing target
                    int target = current.getTotalRuns() + 1;
                    current = createInnings(match, (short) 2, match.getTeam2(), match.getTeam1(), target);
                } else {
                    // Match finished (Innings 2 or cycle 4 completed): archive review, resolve viewpoints, continue seamlessly
                    handleDemoCycleReset(match, inningsList);
                    return;
                }
            }
        }

        List<Player> batters = playerRepository.findByTeam_IdOrderByFullNameAsc(current.getBattingTeam().getId());
        List<Player> bowlers = playerRepository.findByTeam_IdOrderByFullNameAsc(current.getBowlingTeam().getId());
        if (batters.size() < 2 || bowlers.isEmpty()) {
            log.warn("Insufficient players for simulation in match {}", matchId);
            return;
        }

        List<BallEvent> balls = ballRepository.findByInnings_IdOrderBySequenceNoAsc(current.getId());
        Set<Long> dismissedIds = new HashSet<>();
        for (BallEvent b : balls) {
            if (Boolean.TRUE.equals(b.getWicket()) && b.getDismissedPlayer() != null) {
                dismissedIds.add(b.getDismissedPlayer().getId());
            }
        }

        Player[] crease = pickCreaseBatters(batters, balls, dismissedIds);
        Player striker = crease[0];
        Player nonStriker = crease[1];

        int overIndex = current.getLegalBalls() / 6;
        // Rotate bowlers across the final 5 players / bowlers list
        int bowlerPoolStart = Math.max(0, bowlers.size() - 5);
        List<Player> bowlerPool = bowlers.subList(bowlerPoolStart, bowlers.size());
        Player bowler = bowlerPool.get(overIndex % bowlerPool.size());

        BallRequest req = generateWeightedDelivery(striker, nonStriker, bowler);
        var saved = ballService.recordBall(current.getId(), req);

        totalSimulatedBalls.incrementAndGet();
        lastTickAt.set(Instant.now());
        lastOutcome.set("Seq #" + saved.sequenceNo() + " · Ov " + saved.overNumber() + "." + saved.deliveryInOver()
                + " · " + (Boolean.TRUE.equals(saved.wicket()) ? "WICKET!" : saved.totalRuns() + " run(s)")
                + (saved.extraType() != ExtraType.NONE ? " (" + saved.extraType() + ")" : ""));
    }

    private void handleDemoCycleReset(CricketMatch match, List<MatchInnings> inningsList) {
        MatchInnings inn1 = inningsList.get(inningsList.size() - 2);
        MatchInnings inn2 = inningsList.get(inningsList.size() - 1);

        Team winner;
        String result;
        if (inn2.getTotalRuns() >= inn1.getTotalRuns() + 1) {
            winner = inn2.getBattingTeam();
            int wktsLeft = 10 - inn2.getWickets();
            result = winner.getName() + " won by " + wktsLeft + " wicket(s)";
        } else if (inn1.getTotalRuns() > inn2.getTotalRuns()) {
            winner = inn1.getBattingTeam();
            int margin = inn1.getTotalRuns() - inn2.getTotalRuns();
            result = winner.getName() + " won by " + margin + " run(s)";
        } else {
            winner = null;
            result = "Match tied";
        }

        // Only allow up to 2 full T20 pairs (innings 1-2, then 3-4) before archiving the old demo record
        int nextInn = inn2.getInningsNumber() + 1;
        if (nextInn <= 4) {
            match.setWinnerTeam(winner);
            match.setResultSummary(result + " (Previous Demo Round)");
            matchRepository.save(match);
            summaryService.generateMatchReview(match);
            reviewService.resolveViewpointsForMatch(match);
            broadcastLifecycleEvent(match, "match_completed", inn2.getInningsNumber());
            // Start a fresh demo round inside the same demo match while keeping sequence_no strictly monotonic
            Team batFirst = (nextInn == 3) ? match.getTeam2() : match.getTeam1();
            Team bowlFirst = batFirst.getId().equals(match.getTeam1().getId()) ? match.getTeam2() : match.getTeam1();
            createInnings(match, (short) nextInn, batFirst, bowlFirst, null);
        } else {
            // Archive completed demo match permanently into history & spin up a fresh demo match
            match.setSlug("demo-archive-" + match.getId() + "-" + System.currentTimeMillis() / 1000);
            match.setDemo(false);
            match.setStatus(MatchStatus.COMPLETED);
            match.setWinnerTeam(winner);
            match.setResultSummary(result);
            matchRepository.save(match);
            summaryService.generateMatchReview(match);
            reviewService.resolveViewpointsForMatch(match);
            broadcastLifecycleEvent(match, "match_completed", inn2.getInningsNumber());

            CricketMatch fresh = new CricketMatch();
            fresh.setSlug(demoSlug);
            fresh.setTitle("IND vs AUS — Live Demo T20");
            fresh.setMatchType(match.getMatchType());
            fresh.setTeam1(match.getTeam1());
            fresh.setTeam2(match.getTeam2());
            fresh.setVenue(match.getVenue());
            fresh.setScheduledAt(Instant.now());
            fresh.setStatus(MatchStatus.LIVE);
            fresh.setDemo(true);
            CricketMatch savedFresh = matchRepository.save(fresh);
            createInnings(savedFresh, (short) 1, savedFresh.getTeam1(), savedFresh.getTeam2(), null);
        }
    }

    private MatchInnings createInnings(CricketMatch match, short num, Team bat, Team bowl, Integer target) {
        MatchInnings inn = new MatchInnings();
        inn.setMatch(match);
        inn.setInningsNumber(num);
        inn.setBattingTeam(bat);
        inn.setBowlingTeam(bowl);
        inn.setTargetRuns(target);
        inn.setStatus(InningsStatus.IN_PROGRESS);
        return inningsRepository.save(inn);
    }

    private Player[] pickCreaseBatters(List<Player> squad, List<BallEvent> balls, Set<Long> dismissedIds) {
        List<Player> available = squad.stream()
                .filter(p -> !dismissedIds.contains(p.getId()))
                .toList();
        if (available.size() < 2) {
            return new Player[]{squad.get(0), squad.get(1)};
        }
        if (balls.isEmpty()) {
            return new Player[]{available.get(0), available.get(1)};
        }

        BallEvent last = balls.get(balls.size() - 1);
        Player striker = last.getStriker();
        Player nonStriker = last.getNonStriker();

        if (Boolean.TRUE.equals(last.getWicket()) && last.getDismissedPlayer() != null) {
            Long outId = last.getDismissedPlayer().getId();
            Long prevStrikerId = striker.getId();
            Long prevNonStrikerId = nonStriker.getId();
            Player replacement = available.stream()
                    .filter(p -> !p.getId().equals(prevStrikerId) && !p.getId().equals(prevNonStrikerId))
                    .findFirst()
                    .orElse(available.get(0));
            if (outId.equals(prevStrikerId)) {
                striker = replacement;
            } else {
                nonStriker = replacement;
            }
        } else {
            // Rotate strike on odd batter runs
            if (last.getBatterRuns() % 2 == 1) {
                Player tmp = striker;
                striker = nonStriker;
                nonStriker = tmp;
            }
            // Rotate strike at end of legal over
            if (Boolean.TRUE.equals(last.getLegalDelivery())) {
                long legalCount = balls.stream().filter(b -> Boolean.TRUE.equals(b.getLegalDelivery())).count();
                if (legalCount % 6 == 0) {
                    Player tmp = striker;
                    striker = nonStriker;
                    nonStriker = tmp;
                }
            }
        }
        return new Player[]{striker, nonStriker};
    }

    private BallRequest generateWeightedDelivery(Player striker, Player nonStriker, Player bowler) {
        int roll = random.nextInt(100);
        // Realistic weighted T20 probabilities:
        // 0:28%, 1:30%, 2:12%, 4:11%, 6:5%, W:5%, Wide:5%, NoBall:4%
        if (roll < 28) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.NONE, (short) 0, null, null);
        } else if (roll < 58) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 1, ExtraType.NONE, (short) 0, null, null);
        } else if (roll < 70) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 2, ExtraType.NONE, (short) 0, null, null);
        } else if (roll < 81) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 4, ExtraType.NONE, (short) 0, null, null);
        } else if (roll < 86) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 6, ExtraType.NONE, (short) 0, null, null);
        } else if (roll < 91) {
            WicketType[] types = {WicketType.CAUGHT, WicketType.BOWLED, WicketType.LBW, WicketType.RUN_OUT};
            WicketType wt = types[random.nextInt(types.length)];
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.NONE, (short) 0, wt, striker.getId());
        } else if (roll < 96) {
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.WIDE, (short) 1, null, null);
        } else {
            short nbBatRuns = (short) (random.nextInt(3) == 0 ? 4 : random.nextInt(2));
            return new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), nbBatRuns, ExtraType.NO_BALL, (short) 1, null, null);
        }
    }

    private void broadcastLifecycleEvent(CricketMatch match, String type, int inningsNumber) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put("type", type);
        ev.put("matchId", match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId()));
        ev.put("innings", inningsNumber);
        ev.put("resultSummary", match.getResultSummary());
        ev.put("timestamp", Instant.now().toString());
        outboxPublisher.recordAndPublishAfterCommit(match.getId(), type, null, ev);
    }
}
