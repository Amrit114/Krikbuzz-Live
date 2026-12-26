package com.krikbuzz.backend.prediction.service;

import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.prediction.dto.PredictionDtos.*;
import com.krikbuzz.backend.prediction.entity.OverPredictionLock;
import com.krikbuzz.backend.prediction.entity.Prediction;
import com.krikbuzz.backend.prediction.repository.OverPredictionLockRepository;
import com.krikbuzz.backend.prediction.repository.PredictionRepository;
import com.krikbuzz.backend.scoring.service.ScoringService;
import com.krikbuzz.backend.user.service.AchievementService;
import com.krikbuzz.backend.websocket.service.OutboxPublisherService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class PredictionService {

    private final PredictionRepository predictionRepository;
    private final OverPredictionLockRepository lockRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final MatchResolver matchResolver;
    private final OutboxPublisherService outboxPublisher;
    private final AchievementService achievementService;
    private final long simulatorIntervalMs;

    public PredictionService(
            PredictionRepository predictionRepository,
            OverPredictionLockRepository lockRepository,
            InningsRepository inningsRepository,
            BallRepository ballRepository,
            MatchResolver matchResolver,
            OutboxPublisherService outboxPublisher,
            AchievementService achievementService,
            @Value("${app.simulator.interval-ms:3000}") long simulatorIntervalMs) {
        this.predictionRepository = predictionRepository;
        this.lockRepository = lockRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.matchResolver = matchResolver;
        this.outboxPublisher = outboxPublisher;
        this.achievementService = achievementService;
        this.simulatorIntervalMs = simulatorIntervalMs;
    }

    public static String normalizeBucket(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Prediction bucket is required");
        }
        String cleaned = raw.trim().toUpperCase().replace("–", "-").replace(" ", "");
        return switch (cleaned) {
            case "0-5", "LOW" -> "0-5";
            case "6-10", "MEDIUM", "MID" -> "6-10";
            case "11+", "11PLUS", "HIGH" -> "11+";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid prediction bucket. Allowed values: 0-5, 6-10, 11+"
            );
        };
    }

    public static String bucketForRuns(int runs) {
        if (runs <= 5) return "0-5";
        if (runs <= 10) return "6-10";
        return "11+";
    }

    public static int bucketIndex(String bucket) {
        return switch (bucket) {
            case "0-5" -> 0;
            case "6-10" -> 1;
            case "11+" -> 2;
            default -> throw new IllegalArgumentException("Unknown bucket: " + bucket);
        };
    }

    /**
     * Exact bucket = 10 pts, adjacent bucket = 3 pts, opposite bucket = 0 pts.
     */
    public static int calculatePoints(String predictedBucket, int actualRuns) {
        String actualBucket = bucketForRuns(actualRuns);
        int diff = Math.abs(bucketIndex(predictedBucket) - bucketIndex(actualBucket));
        if (diff == 0) return 10;
        if (diff == 1) return 3;
        return 0;
    }

    @Transactional
    public PredictionResponse submitPrediction(String matchKey, Long userId, PredictionRequest request) {
        CricketMatch match = matchResolver.resolve(matchKey);
        if (match.getStatus() != MatchStatus.LIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Predictions are only open for LIVE matches");
        }

        MatchInnings currentInnings = getCurrentInnings(match.getId());
        if (currentInnings.getStatus() != InningsStatus.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Current innings has ended");
        }

        short inningsNum = request.innings() != null
                ? request.innings().shortValue()
                : currentInnings.getInningsNumber();

        if (inningsNum != currentInnings.getInningsNumber()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Predictions are only accepted for the current innings");
        }

        int currentLegalBalls = currentInnings.getLegalBalls();
        int nextOpenOver = (currentLegalBalls / 6) + 1;
        // If balls have already started in the current over, open window shifts to the next over
        long ballsInStartingOver = ballRepository.countBallsInOver(match.getId(), inningsNum, (short) nextOpenOver);
        int defaultTargetOver = ballsInStartingOver > 0 ? nextOpenOver + 1 : nextOpenOver;
        int targetOver = request.over() != null ? request.over() : defaultTargetOver;

        int maxOvers = ScoringService.getMaxOvers(match.getMatchType());
        if (targetOver < 1 || (maxOvers > 0 && targetOver > maxOvers)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target over is outside match range");
        }

        // Lock check: atomic DB row check + ball-started check
        OverPredictionLock lock = lockRepository
                .findForUpdate(match.getId(), inningsNum, targetOver)
                .orElse(null);

        if (lock != null && !"OPEN".equals(lock.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Predictions for over " + targetOver + " are already " + lock.getStatus()
            );
        }

        long existingBallsInTargetOver = ballRepository.countBallsInOver(match.getId(), inningsNum, (short) targetOver);
        if (existingBallsInTargetOver > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Predictions for over " + targetOver + " are locked because the over has started"
            );
        }

        // Ensure OPEN lock row exists
        if (lock == null) {
            OverPredictionLock created = new OverPredictionLock();
            created.setMatchId(match.getId());
            created.setInningsNumber(inningsNum);
            created.setOverNumber(targetOver);
            created.setStatus("OPEN");
            lockRepository.save(created);
        }

        // Enforce one prediction per user per match+innings+over
        if (predictionRepository.findByUserIdAndMatchIdAndInningsNumberAndOverNumber(
                userId, match.getId(), inningsNum, targetOver).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already submitted a prediction for over " + targetOver
            );
        }

        String bucket = normalizeBucket(request.bucket());
        Prediction prediction = new Prediction();
        prediction.setUserId(userId);
        prediction.setMatchId(match.getId());
        prediction.setInningsNumber(inningsNum);
        prediction.setOverNumber(targetOver);
        prediction.setBucket(bucket);
        prediction.setStatus("PENDING");
        Prediction saved = predictionRepository.save(prediction);

        achievementService.unlock(
                userId,
                "FIRST_PREDICTION",
                "First Call",
                "Submitted your first over-by-over run prediction."
        );

        return toResponse(saved, match.getSlug());
    }

    /**
     * Called inside BallService's transaction whenever a delivery is recorded.
     * Atomically locks the over when its first ball is bowled.
     */
    @Transactional
    public void lockOverOnFirstBall(CricketMatch match, short inningsNumber, int overNumber) {
        OverPredictionLock lock = lockRepository
                .findForUpdate(match.getId(), inningsNumber, overNumber)
                .orElse(null);

        boolean newlyLocked = false;
        if (lock == null) {
            lock = new OverPredictionLock();
            lock.setMatchId(match.getId());
            lock.setInningsNumber(inningsNumber);
            lock.setOverNumber(overNumber);
            lock.setStatus("LOCKED");
            lock.setLockedAt(Instant.now());
            lockRepository.save(lock);
            newlyLocked = true;
        } else if ("OPEN".equals(lock.getStatus())) {
            lock.setStatus("LOCKED");
            lock.setLockedAt(Instant.now());
            lockRepository.save(lock);
            newlyLocked = true;
        }

        if (newlyLocked) {
            List<Prediction> preds = predictionRepository.findByMatchIdAndInningsNumberAndOverNumber(
                    match.getId(), inningsNumber, overNumber
            );
            for (Prediction p : preds) {
                if ("PENDING".equals(p.getStatus())) {
                    p.setStatus("LOCKED");
                    predictionRepository.save(p);
                }
            }
            Map<String, Object> ev = new LinkedHashMap<>();
            ev.put("type", "prediction_locked");
            ev.put("matchId", match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId()));
            ev.put("innings", inningsNumber);
            ev.put("over", overNumber);
            ev.put("timestamp", Instant.now().toString());
            outboxPublisher.recordAndPublishAfterCommit(match.getId(), "prediction_locked", null, ev);
        }
    }

    /**
     * Called inside BallService's transaction when an over completes (6th legal ball)
     * or when an innings ends mid-over.
     */
    @Transactional
    public void scoreOver(CricketMatch match, short inningsNumber, int overNumber) {
        OverPredictionLock lock = lockRepository
                .findForUpdate(match.getId(), inningsNumber, overNumber)
                .orElse(null);

        if (lock != null && "SCORED".equals(lock.getStatus())) {
            return;
        }

        Long rawRuns = ballRepository.sumRunsForOver(match.getId(), inningsNumber, (short) overNumber);
        int actualRuns = rawRuns == null ? 0 : rawRuns.intValue();
        Instant now = Instant.now();

        if (lock == null) {
            lock = new OverPredictionLock();
            lock.setMatchId(match.getId());
            lock.setInningsNumber(inningsNumber);
            lock.setOverNumber(overNumber);
            lock.setLockedAt(now);
        }
        lock.setStatus("SCORED");
        lock.setActualRuns(actualRuns);
        lock.setScoredAt(now);
        lockRepository.save(lock);

        List<Prediction> preds = predictionRepository.findByMatchIdAndInningsNumberAndOverNumber(
                match.getId(), inningsNumber, overNumber
        );
        int exactCount = 0;
        for (Prediction p : preds) {
            int pts = calculatePoints(p.getBucket(), actualRuns);
            p.setActualRuns(actualRuns);
            p.setPoints(pts);
            p.setStatus("SCORED");
            p.setScoredAt(now);
            predictionRepository.save(p);
            if (pts == 10) {
                exactCount++;
                achievementService.unlock(
                        p.getUserId(),
                        "EXACT_CALL",
                        "Bullseye Analyst",
                        "Nailed an exact over-runs bucket for 10 points."
                );
            }
        }

        String slug = match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId());
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put("type", "prediction_scored");
        ev.put("matchId", slug);
        ev.put("innings", inningsNumber);
        ev.put("over", overNumber);
        ev.put("actualRuns", actualRuns);
        ev.put("actualBucket", bucketForRuns(actualRuns));
        ev.put("scoredCount", preds.size());
        ev.put("exactHits", exactCount);
        ev.put("timestamp", now.toString());
        outboxPublisher.recordAndPublishAfterCommit(match.getId(), "prediction_scored", null, ev);

        if (!preds.isEmpty()) {
            Map<String, Object> lbEv = new LinkedHashMap<>();
            lbEv.put("type", "leaderboard_updated");
            lbEv.put("matchId", slug);
            lbEv.put("innings", inningsNumber);
            lbEv.put("over", overNumber);
            lbEv.put("timestamp", now.toString());
            outboxPublisher.recordAndPublishAfterCommit(match.getId(), "leaderboard_updated", null, lbEv);
        }
    }

    @Transactional(readOnly = true)
    public PredictionStateResponse getPredictionState(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        List<MatchInnings> inningsList = inningsRepository.findByMatch_IdOrderByInningsNumberAsc(match.getId());
        if (inningsList.isEmpty()) {
            return new PredictionStateResponse(
                    match.getSlug(), match.getId(), 0, 0, 1, 0, 0, false, "CLOSED",
                    Map.of("0-5", 0L, "6-10", 0L, "11+", 0L)
            );
        }
        MatchInnings current = inningsList.get(inningsList.size() - 1);
        int legal = current.getLegalBalls();
        int currentOver = (legal / 6) + 1;
        int legalInOver = legal % 6;
        long ballsInCurrentOver = ballRepository.countBallsInOver(match.getId(), current.getInningsNumber(), (short) currentOver);

        int maxOvers = ScoringService.getMaxOvers(match.getMatchType());
        int openOver = ballsInCurrentOver > 0 ? currentOver + 1 : currentOver;
        boolean accepting = match.getStatus() == MatchStatus.LIVE
                && current.getStatus() == InningsStatus.IN_PROGRESS
                && (maxOvers == 0 || openOver <= maxOvers);

        int ballsLeftToLock = ballsInCurrentOver > 0 ? Math.max(1, 6 - legalInOver) : 1;
        int estSec = (int) Math.ceil((ballsLeftToLock * simulatorIntervalMs) / 1000.0);

        String currentLockStatus = lockRepository
                .findByMatchIdAndInningsNumberAndOverNumber(match.getId(), current.getInningsNumber(), currentOver)
                .map(OverPredictionLock::getStatus)
                .orElse(ballsInCurrentOver > 0 ? "LOCKED" : "OPEN");

        Map<String, Long> dist = new LinkedHashMap<>();
        dist.put("0-5", 0L);
        dist.put("6-10", 0L);
        dist.put("11+", 0L);
        if (accepting) {
            for (Prediction p : predictionRepository.findByMatchIdAndInningsNumberAndOverNumber(
                    match.getId(), current.getInningsNumber(), openOver)) {
                dist.merge(p.getBucket(), 1L, Long::sum);
            }
        }

        return new PredictionStateResponse(
                match.getSlug(),
                match.getId(),
                current.getInningsNumber(),
                currentOver,
                openOver,
                legalInOver,
                accepting ? estSec : 0,
                accepting,
                currentLockStatus,
                dist
        );
    }

    @Transactional(readOnly = true)
    public List<PredictionResponse> getUserPredictionsForMatch(String matchKey, Long userId) {
        CricketMatch match = matchResolver.resolve(matchKey);
        return predictionRepository.findByUserIdAndMatchIdOrderByCreatedAtDesc(userId, match.getId())
                .stream()
                .map(p -> toResponse(p, match.getSlug()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PredictionResponse> getAllUserPredictions(Long userId) {
        return predictionRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(p -> toResponse(p, null))
                .toList();
    }

    private MatchInnings getCurrentInnings(Long matchId) {
        List<MatchInnings> list = inningsRepository.findByMatch_IdOrderByInningsNumberAsc(matchId);
        if (list.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Match has no active innings yet");
        }
        return list.get(list.size() - 1);
    }

    private PredictionResponse toResponse(Prediction p, String slug) {
        return new PredictionResponse(
                p.getId(),
                p.getUserId(),
                p.getMatchId(),
                slug,
                p.getInningsNumber(),
                p.getOverNumber(),
                p.getBucket(),
                p.getActualRuns(),
                p.getPoints(),
                p.getStatus(),
                p.getCreatedAt(),
                p.getScoredAt()
        );
    }
}
