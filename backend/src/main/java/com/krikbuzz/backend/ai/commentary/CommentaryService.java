package com.krikbuzz.backend.ai.commentary;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.entity.Commentary;
import com.krikbuzz.backend.ai.repository.CommentaryRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.websocket.service.OutboxPublisherService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class CommentaryService {

    private static final Logger log = LoggerFactory.getLogger(CommentaryService.class);

    private final CommentaryRepository commentaryRepository;
    private final MatchResolver matchResolver;
    private final LlmClientService llmClient;
    private final OutboxPublisherService outboxPublisher;

    public CommentaryService(
            CommentaryRepository commentaryRepository,
            MatchResolver matchResolver,
            LlmClientService llmClient,
            OutboxPublisherService outboxPublisher) {
        this.commentaryRepository = commentaryRepository;
        this.matchResolver = matchResolver;
        this.llmClient = llmClient;
        this.outboxPublisher = outboxPublisher;
    }

    public record BallCommentaryInput(
            Long ballId,
            Long matchId,
            String matchSlug,
            Long sequenceNo,
            int inningsNumber,
            int overNumber,
            int deliveryInOver,
            String strikerName,
            String bowlerName,
            int batterRuns,
            int extras,
            int totalRuns,
            String extraType,
            boolean wicket,
            String wicketType,
            String dismissedPlayerName
    ) {}

    public record CommentaryResponse(
            Long id,
            Long ballId,
            Long sequenceNo,
            String text,
            String source,
            String status,
            Instant createdAt
    ) {}

    /**
     * Runs asynchronously on aiExecutor AFTER the ball event transaction commits.
     * Live score broadcasting NEVER waits for LLM latency.
     */
    @Async("aiExecutor")
    public void generateAndBroadcastAsync(BallCommentaryInput input) {
        try {
            if (commentaryRepository.existsByBallId(input.ballId())) {
                return;
            }
            String text;
            String source = "FALLBACK";

            if (llmClient.isConfigured()) {
                String systemPrompt = """
                        Generate EXACTLY ONE punchy line of cricket commentary (max 22 words).
                        Use ONLY the supplied delivery facts. Do NOT invent player stats, pitch claims,
                        crowd numbers, shot types not implied by the runs, or future predictions.
                        """;
                String userPrompt = String.format(
                        "Over %d.%d | Bowler: %s | Striker: %s | BatterRuns: %d | Extras: %d (%s) | TotalRuns: %d | Wicket: %s%s",
                        input.overNumber(), input.deliveryInOver(),
                        safe(input.bowlerName(), "Bowler"),
                        safe(input.strikerName(), "Batter"),
                        input.batterRuns(), input.extras(), input.extraType(), input.totalRuns(),
                        input.wicket(),
                        input.wicket() ? " (" + safe(input.wicketType(), "OUT") + ", dismissed: " + safe(input.dismissedPlayerName(), "batter") + ")" : ""
                );
                Optional<String> aiLine = llmClient.generateText(systemPrompt, userPrompt);
                if (aiLine.isPresent()) {
                    text = sanitizeOneLine(aiLine.get());
                    source = "GEMINI";
                } else {
                    text = buildFallbackCommentary(input);
                }
            } else {
                text = buildFallbackCommentary(input);
                source = "GROUNDED_ENGINE";
            }

            Commentary saved = saveIfAbsent(input, text, source);
            if (saved != null) {
                Map<String, Object> ev = new LinkedHashMap<>();
                ev.put("type", "commentary");
                ev.put("matchId", input.matchSlug());
                ev.put("ballId", input.ballId());
                ev.put("seq", input.sequenceNo());
                ev.put("sequenceNo", input.sequenceNo());
                ev.put("over", input.overNumber());
                ev.put("ball", input.deliveryInOver());
                ev.put("text", saved.getText());
                ev.put("source", saved.getSource());
                ev.put("timestamp", saved.getCreatedAt().toString());
                outboxPublisher.broadcastDirect(input.matchId(), null, ev);
            }
        } catch (Exception ex) {
            log.warn("Async commentary generation skipped for ball {}: {}", input.ballId(), ex.getMessage());
        }
    }

    @Transactional
    public Commentary saveIfAbsent(BallCommentaryInput input, String text, String source) {
        if (commentaryRepository.existsByBallId(input.ballId())) {
            return null;
        }
        Commentary c = new Commentary();
        c.setBallId(input.ballId());
        c.setMatchId(input.matchId());
        c.setSequenceNo(input.sequenceNo());
        c.setText(text.length() > 590 ? text.substring(0, 590) : text);
        c.setSource(source);
        c.setStatus("READY");
        return commentaryRepository.save(c);
    }

    @Transactional(readOnly = true)
    public List<CommentaryResponse> getMatchCommentary(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        return commentaryRepository.findByMatchIdOrderBySequenceNoDesc(match.getId())
                .stream()
                .map(c -> new CommentaryResponse(
                        c.getId(), c.getBallId(), c.getSequenceNo(),
                        c.getText(), c.getSource(), c.getStatus(), c.getCreatedAt()
                ))
                .toList();
    }

    public String buildFallbackCommentary(BallCommentaryInput in) {
        String overLabel = in.overNumber() + "." + in.deliveryInOver();
        String bowler = safe(in.bowlerName(), "The bowler");
        String striker = safe(in.strikerName(), "the batter");

        if (in.wicket()) {
            String dismissed = safe(in.dismissedPlayerName(), striker);
            String wt = safe(in.wicketType(), "OUT").replace('_', ' ').toLowerCase();
            return overLabel + " — WICKET! " + dismissed + " is dismissed (" + wt + ") off " + bowler
                    + (in.totalRuns() > 0 ? ", " + in.totalRuns() + " run(s) added." : " without adding a run.");
        }
        if ("WIDE".equals(in.extraType())) {
            return overLabel + " — Wide from " + bowler + ". " + in.extras() + " extra run(s) added; ball must be re-bowled.";
        }
        if ("NO_BALL".equals(in.extraType())) {
            return overLabel + " — No-ball by " + bowler + "! " + in.totalRuns() + " total run(s) on the illegal delivery.";
        }
        if ("BYE".equals(in.extraType()) || "LEG_BYE".equals(in.extraType())) {
            return overLabel + " — " + in.extras() + " extra run(s) via " + in.extraType().replace('_', ' ').toLowerCase() + ".";
        }
        if (in.batterRuns() == 6) {
            return overLabel + " — SIX! " + striker + " clears the rope off " + bowler + " for six runs.";
        }
        if (in.batterRuns() == 4) {
            return overLabel + " — FOUR! " + striker + " strikes a boundary off " + bowler + ".";
        }
        if (in.batterRuns() == 0) {
            return overLabel + " — Dot ball. " + bowler + " keeps " + striker + " scoreless on this delivery.";
        }
        if (in.batterRuns() == 1) {
            return overLabel + " — Single taken. " + striker + " collects 1 run off " + bowler + ".";
        }
        return overLabel + " — " + striker + " adds " + in.batterRuns() + " runs off " + bowler + ".";
    }

    private String sanitizeOneLine(String raw) {
        return raw.replaceAll("\\s+", " ").replaceAll("^\"|\"$", "").trim();
    }

    private String safe(String val, String fallback) {
        return (val == null || val.isBlank()) ? fallback : val;
    }
}
