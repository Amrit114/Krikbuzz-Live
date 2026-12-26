package com.krikbuzz.backend.cricket.ball.service;

import com.krikbuzz.backend.ai.commentary.CommentaryService;
import com.krikbuzz.backend.ai.commentary.CommentaryService.BallCommentaryInput;
import com.krikbuzz.backend.ai.entity.Commentary;
import com.krikbuzz.backend.ai.repository.CommentaryRepository;
import com.krikbuzz.backend.arena.service.ArenaService;
import com.krikbuzz.backend.cricket.ball.dto.BallRequest;
import com.krikbuzz.backend.cricket.ball.dto.BallResponse;
import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.cricket.player.entity.Player;
import com.krikbuzz.backend.cricket.player.repository.PlayerRepository;
import com.krikbuzz.backend.prediction.service.PredictionService;
import com.krikbuzz.backend.scoring.service.ScoringService;
import com.krikbuzz.backend.websocket.service.OutboxPublisherService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class BallService {

    private final BallRepository ballRepository;
    private final InningsRepository inningsRepository;
    private final MatchRepository matchRepository;
    private final PlayerRepository playerRepository;
    private final MatchResolver matchResolver;
    private final OutboxPublisherService outboxPublisher;
    private final PredictionService predictionService;
    private final CommentaryService commentaryService;
    private final CommentaryRepository commentaryRepository;
    private final ArenaService arenaService;

    public BallService(
            BallRepository ballRepository,
            InningsRepository inningsRepository,
            MatchRepository matchRepository,
            PlayerRepository playerRepository,
            MatchResolver matchResolver,
            OutboxPublisherService outboxPublisher,
            PredictionService predictionService,
            CommentaryService commentaryService,
            CommentaryRepository commentaryRepository,
            ArenaService arenaService) {
        this.ballRepository = ballRepository;
        this.inningsRepository = inningsRepository;
        this.matchRepository = matchRepository;
        this.playerRepository = playerRepository;
        this.matchResolver = matchResolver;
        this.outboxPublisher = outboxPublisher;
        this.predictionService = predictionService;
        this.commentaryService = commentaryService;
        this.commentaryRepository = commentaryRepository;
        this.arenaService = arenaService;
    }

    @Transactional
    public BallResponse recordBall(Long inningsId, BallRequest request) {
        return recordBallInternal(inningsId, request, true, true);
    }

    /**
     * Used by DemoDataSeeder to insert historical ball-by-ball records silently without broadcasting live WS spam.
     */
    @Transactional
    public BallResponse recordSeedBall(Long inningsId, BallRequest request) {
        return recordBallInternal(inningsId, request, false, false);
    }

    private BallResponse recordBallInternal(
            Long inningsId,
            BallRequest request,
            boolean broadcastLive,
            boolean generateAiCommentary) {

        MatchInnings initialInnings = inningsRepository.findById(inningsId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Innings not found"));

        Long matchId = initialInnings.getMatch().getId();

        CricketMatch match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match not found"));

        MatchInnings innings = inningsRepository.findByIdForUpdate(inningsId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Innings not found"));

        if (match.getStatus() != MatchStatus.LIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Match is not live");
        }
        if (innings.getStatus() != InningsStatus.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Innings is not in progress");
        }

        validateDelivery(request);

        Player striker = getPlayer(request.strikerId());
        Player nonStriker = getPlayer(request.nonStrikerId());
        Player bowler = getPlayer(request.bowlerId());

        if (striker.getId().equals(nonStriker.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Striker and non-striker must be different players");
        }

        Long battingTeamId = innings.getBattingTeam().getId();
        Long bowlingTeamId = innings.getBowlingTeam().getId();

        if (!striker.getTeam().getId().equals(battingTeamId) || !nonStriker.getTeam().getId().equals(battingTeamId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both batters must belong to the batting team");
        }
        if (!bowler.getTeam().getId().equals(bowlingTeamId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bowler must belong to the bowling team");
        }

        Player dismissedPlayer = null;
        if (request.dismissedPlayerId() != null) {
            dismissedPlayer = getPlayer(request.dismissedPlayerId());
            if (!dismissedPlayer.getId().equals(striker.getId()) && !dismissedPlayer.getId().equals(nonStriker.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dismissed player must be striker or non-striker");
            }
        }

        int batterRuns = request.batterRuns();
        int extras = request.extras();
        int totalRuns = batterRuns + extras;
        boolean legalDelivery = request.extraType() != ExtraType.WIDE && request.extraType() != ExtraType.NO_BALL;

        int legalBallsBefore = innings.getLegalBalls();
        short overNumber = (short) (legalBallsBefore / 6 + 1);
        short previousDelivery = ballRepository.findMaxDeliveryInOver(inningsId, overNumber);
        short deliveryInOver = (short) (previousDelivery + 1);
        long sequenceNo = ballRepository.findMaxSequenceNo(matchId) + 1;

        // Lock predictions for this over atomically on its very first delivery
        if (broadcastLive && previousDelivery == 0) {
            predictionService.lockOverOnFirstBall(match, innings.getInningsNumber(), overNumber);
        }

        BallEvent ball = new BallEvent();
        ball.setMatch(match);
        ball.setInnings(innings);
        ball.setSequenceNo(sequenceNo);
        ball.setOverNumber(overNumber);
        ball.setDeliveryInOver(deliveryInOver);
        ball.setStriker(striker);
        ball.setNonStriker(nonStriker);
        ball.setBowler(bowler);
        ball.setBatterRuns((short) batterRuns);
        ball.setExtras((short) extras);
        ball.setTotalRuns((short) totalRuns);
        ball.setExtraType(request.extraType());
        ball.setLegalDelivery(legalDelivery);
        boolean wicket = request.wicketType() != null;
        ball.setWicket(wicket);
        ball.setWicketType(request.wicketType());
        ball.setDismissedPlayer(dismissedPlayer);

        BallEvent savedBall = ballRepository.save(ball);

        // Update authoritative innings score
        innings.setTotalRuns(innings.getTotalRuns() + totalRuns);
        innings.setExtras(innings.getExtras() + extras);
        if (wicket) innings.setWickets(innings.getWickets() + 1);
        if (legalDelivery) innings.setLegalBalls(innings.getLegalBalls() + 1);

        int maxOvers = ScoringService.getMaxOvers(match.getMatchType());
        boolean allOut = innings.getWickets() >= 10;
        boolean oversFinished = maxOvers > 0 && innings.getLegalBalls() >= maxOvers * 6;
        boolean targetReached = innings.getTargetRuns() != null && innings.getTotalRuns() >= innings.getTargetRuns();
        boolean inningsCompletedNow = allOut || oversFinished || targetReached;

        if (inningsCompletedNow) {
            innings.setStatus(InningsStatus.COMPLETED);
        }
        inningsRepository.save(innings);

        // Score predictions when the 6th legal ball completes an over OR innings completes mid-over
        boolean overCompletedNow = legalDelivery && (innings.getLegalBalls() % 6 == 0);
        if (broadcastLive && (overCompletedNow || inningsCompletedNow)) {
            predictionService.scoreOver(match, innings.getInningsNumber(), overNumber);
        }
        // Score entertainment next-ball predictions inside the transaction
        if (broadcastLive) {
            arenaService.evaluateBallPredictions(matchId, savedBall.getSequenceNo(), batterRuns, request.extraType(), wicket);
        }

        String slug = match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId());

        if (broadcastLive) {
            Map<String, Object> ev = new LinkedHashMap<>();
            ev.put("type", "ball");
            ev.put("matchId", slug);
            ev.put("numericMatchId", matchId);
            ev.put("inningsId", innings.getId());
            ev.put("innings", innings.getInningsNumber());
            ev.put("seq", savedBall.getSequenceNo());
            ev.put("sequenceNo", savedBall.getSequenceNo());
            ev.put("over", savedBall.getOverNumber().intValue());
            ev.put("overNumber", savedBall.getOverNumber().intValue());
            ev.put("ball", savedBall.getDeliveryInOver().intValue());
            ev.put("deliveryInOver", savedBall.getDeliveryInOver().intValue());
            ev.put("runs", savedBall.getTotalRuns().intValue());
            ev.put("batterRuns", savedBall.getBatterRuns().intValue());
            ev.put("extras", savedBall.getExtras().intValue());
            ev.put("extraType", savedBall.getExtraType().name());
            ev.put("legalDelivery", legalDelivery);
            ev.put("wicket", wicket);
            ev.put("wicketType", savedBall.getWicketType() != null ? savedBall.getWicketType().name() : null);
            ev.put("strikerName", striker.getFullName());
            ev.put("nonStrikerName", nonStriker.getFullName());
            ev.put("bowlerName", bowler.getFullName());
            ev.put("dismissedPlayerName", dismissedPlayer != null ? dismissedPlayer.getFullName() : null);
            ev.put("totalRuns", innings.getTotalRuns());
            ev.put("wickets", innings.getWickets());
            ev.put("legalBalls", innings.getLegalBalls());
            ev.put("overs", ScoringService.formatOvers(innings.getLegalBalls()));
            ev.put("runRate", ScoringService.calculateRunRate(innings.getTotalRuns(), innings.getLegalBalls()));
            ev.put("targetRuns", innings.getTargetRuns());
            ev.put("inningsCompleted", inningsCompletedNow);
            ev.put("timestamp", savedBall.getCreatedAt().toString());
            outboxPublisher.recordAndPublishAfterCommit(matchId, "ball", savedBall.getSequenceNo(), ev);
        }

        if (generateAiCommentary) {
            BallCommentaryInput aiInput = new BallCommentaryInput(
                    savedBall.getId(), matchId, slug, savedBall.getSequenceNo(),
                    innings.getInningsNumber(), savedBall.getOverNumber(), savedBall.getDeliveryInOver(),
                    striker.getFullName(), bowler.getFullName(),
                    savedBall.getBatterRuns(), savedBall.getExtras(), savedBall.getTotalRuns(),
                    savedBall.getExtraType().name(), wicket,
                    savedBall.getWicketType() != null ? savedBall.getWicketType().name() : null,
                    dismissedPlayer != null ? dismissedPlayer.getFullName() : null
            );
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        commentaryService.generateAndBroadcastAsync(aiInput);
                    }
                });
            } else {
                commentaryService.generateAndBroadcastAsync(aiInput);
            }
        }

        return mapToResponse(savedBall, slug, null);
    }

    @Transactional(readOnly = true)
    public List<BallResponse> getMatchBalls(String matchKey, Long since) {
        CricketMatch match = matchResolver.resolve(matchKey);
        String slug = match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId());
        List<BallEvent> balls = (since != null && since >= 0)
                ? ballRepository.findByMatch_IdAndSequenceNoGreaterThanOrderBySequenceNoAsc(match.getId(), since)
                : ballRepository.findByMatch_IdOrderBySequenceNoAsc(match.getId());

        Map<Long, String> commentaryMap = commentaryRepository.findByMatchIdOrderBySequenceNoAsc(match.getId())
                .stream()
                .collect(Collectors.toMap(Commentary::getBallId, Commentary::getText, (a, b) -> a));

        return balls.stream()
                .map(b -> mapToResponse(b, slug, commentaryMap.get(b.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BallResponse> getInningsBalls(Long inningsId) {
        MatchInnings innings = inningsRepository.findById(inningsId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Innings not found"));
        String slug = innings.getMatch().getSlug() != null
                ? innings.getMatch().getSlug()
                : String.valueOf(innings.getMatch().getId());

        Map<Long, String> commentaryMap = commentaryRepository.findByMatchIdOrderBySequenceNoAsc(innings.getMatch().getId())
                .stream()
                .collect(Collectors.toMap(Commentary::getBallId, Commentary::getText, (a, b) -> a));

        return ballRepository.findByInnings_IdOrderBySequenceNoAsc(inningsId).stream()
                .map(b -> mapToResponse(b, slug, commentaryMap.get(b.getId())))
                .toList();
    }

    private void validateDelivery(BallRequest request) {
        ExtraType extraType = request.extraType();
        int batterRuns = request.batterRuns();
        int extras = request.extras();

        if (extraType == ExtraType.NONE && extras != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Normal delivery cannot contain extras");
        }
        if ((extraType == ExtraType.WIDE || extraType == ExtraType.NO_BALL
                || extraType == ExtraType.BYE || extraType == ExtraType.LEG_BYE) && extras < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This extra type requires at least one extra run");
        }
        if ((extraType == ExtraType.WIDE || extraType == ExtraType.BYE || extraType == ExtraType.LEG_BYE) && batterRuns != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Batter runs are not allowed for this delivery type");
        }

        boolean hasWicketType = request.wicketType() != null;
        boolean hasDismissedPlayer = request.dismissedPlayerId() != null;
        if (hasWicketType != hasDismissedPlayer) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wicket type and dismissed player must be provided together");
        }
        if (extraType == ExtraType.WIDE && hasWicketType
                && request.wicketType() != WicketType.RUN_OUT
                && request.wicketType() != WicketType.STUMPED
                && request.wicketType() != WicketType.HIT_WICKET) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This dismissal is not supported on a wide");
        }
        if (extraType == ExtraType.NO_BALL && hasWicketType
                && request.wicketType() != WicketType.RUN_OUT
                && request.wicketType() != WicketType.HIT_WICKET) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This dismissal is not supported on a no-ball");
        }
    }

    private Player getPlayer(Long playerId) {
        return playerRepository.findById(playerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found: " + playerId));
    }

    private BallResponse mapToResponse(BallEvent ball, String slug, String commentary) {
        return new BallResponse(
                ball.getId(),
                ball.getMatch().getId(),
                slug,
                ball.getInnings().getId(),
                ball.getInnings().getInningsNumber(),
                ball.getSequenceNo(),
                ball.getSequenceNo(),
                ball.getOverNumber(),
                ball.getOverNumber().intValue(),
                ball.getDeliveryInOver(),
                ball.getDeliveryInOver().intValue(),
                ball.getStriker().getId(),
                ball.getStriker().getFullName(),
                ball.getNonStriker().getId(),
                ball.getNonStriker().getFullName(),
                ball.getBowler().getId(),
                ball.getBowler().getFullName(),
                ball.getBatterRuns(),
                ball.getExtras(),
                ball.getTotalRuns(),
                ball.getTotalRuns().intValue(),
                ball.getExtraType(),
                ball.getLegalDelivery(),
                ball.getWicket(),
                ball.getWicketType(),
                ball.getDismissedPlayer() == null ? null : ball.getDismissedPlayer().getId(),
                ball.getDismissedPlayer() == null ? null : ball.getDismissedPlayer().getFullName(),
                commentary,
                ball.getCreatedAt(),
                ball.getCreatedAt().toString()
        );
    }
}
