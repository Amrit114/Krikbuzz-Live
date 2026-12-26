package com.krikbuzz.backend.websocket;

import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class MatchWebSocketHub {

    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketHub.class);

    private final MatchResolver matchResolver;
    private final BallRepository ballRepository;
    private final InningsRepository inningsRepository;
    private final ObjectMapper objectMapper;

    private final Map<Long, Set<ClientConnection>> matchSessions = new ConcurrentHashMap<>();
    private final Map<String, ClientConnection> sessionIndex = new ConcurrentHashMap<>();

    public MatchWebSocketHub(
            MatchResolver matchResolver,
            BallRepository ballRepository,
            InningsRepository inningsRepository,
            ObjectMapper objectMapper) {
        this.matchResolver = matchResolver;
        this.ballRepository = ballRepository;
        this.inningsRepository = inningsRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * Synchronized replay-to-live handoff:
     * 1. Register connection in REPLAYING mode so every newly committed ball is buffered.
     * 2. Capture the latest committed sequence number as the replay boundary.
     * 3. Replay persisted balls strictly after `sinceSeq` up to `boundarySeq` in ASC order.
     * 4. Drain buffered live events with seq > lastSentSeq (deduplicated) and switch to LIVE atomically.
     */
    public void registerAndReplay(WebSocketSession session, String matchKey, long sinceSeq) {
        CricketMatch match;
        try {
            match = matchResolver.resolve(matchKey);
        } catch (Exception ex) {
            sendRawSafely(session, toJson(Map.of(
                    "type", "error",
                    "message", "Match not found: " + matchKey,
                    "timestamp", Instant.now().toString()
            )));
            closeQuietly(session);
            return;
        }

        Long matchId = match.getId();
        String matchSlug = match.getSlug() != null ? match.getSlug() : String.valueOf(matchId);
        ClientConnection conn = new ClientConnection(session, matchId, matchSlug, sinceSeq);

        // Step 1: Register BEFORE reading replay boundary so no committed event can slip through
        sessionIndex.put(session.getId(), conn);
        matchSessions.computeIfAbsent(matchId, k -> new CopyOnWriteArraySet<>()).add(conn);

        try {
            // Step 2: Capture boundary after registration
            long boundarySeq = ballRepository.findMaxSequenceNo(matchId);

            // Step 3: Load & replay missed balls up to boundary
            int replayedCount = 0;
            if (boundarySeq > sinceSeq) {
                List<BallEvent> missed = ballRepository
                        .findByMatch_IdAndSequenceNoGreaterThanAndSequenceNoLessThanEqualOrderBySequenceNoAsc(
                                matchId, sinceSeq, boundarySeq
                        );

                Map<Short, MatchInnings> inningsMap = new HashMap<>();
                for (MatchInnings inn : inningsRepository.findByMatch_IdOrderByInningsNumberAsc(matchId)) {
                    inningsMap.put(inn.getInningsNumber(), inn);
                }

                // Reconstruct cumulative totals accurately for replayed balls
                int runningTotal = 0;
                int runningWickets = 0;
                int runningLegal = 0;
                short lastInningsNum = -1;
                List<BallEvent> allUpToBoundary = sinceSeq > 0
                        ? ballRepository.findByMatch_IdAndSequenceNoGreaterThanAndSequenceNoLessThanEqualOrderBySequenceNoAsc(
                                matchId, 0L, boundarySeq)
                        : missed;

                Map<Long, int[]> runningBySeq = new HashMap<>();
                for (BallEvent b : allUpToBoundary) {
                    short innNum = b.getInnings().getInningsNumber();
                    if (innNum != lastInningsNum) {
                        runningTotal = 0;
                        runningWickets = 0;
                        runningLegal = 0;
                        lastInningsNum = innNum;
                    }
                    runningTotal += b.getTotalRuns();
                    if (Boolean.TRUE.equals(b.getWicket())) runningWickets++;
                    if (Boolean.TRUE.equals(b.getLegalDelivery())) runningLegal++;
                    runningBySeq.put(b.getSequenceNo(), new int[]{runningTotal, runningWickets, runningLegal});
                }

                for (BallEvent b : missed) {
                    int[] snap = runningBySeq.getOrDefault(b.getSequenceNo(), new int[]{b.getTotalRuns(), 0, 1});
                    MatchInnings inn = inningsMap.get(b.getInnings().getInningsNumber());
                    Map<String, Object> payload = buildReplayBallPayload(b, matchSlug, snap[0], snap[1], snap[2], inn);
                    String json = toJson(payload);
                    synchronized (conn.sendLock) {
                        if (b.getSequenceNo() > conn.lastSentSeq) {
                            sendRaw(conn.session, json);
                            conn.lastSentSeq = b.getSequenceNo();
                            replayedCount++;
                        }
                    }
                }
            }

            // Step 4: Drain buffered live events and flip to LIVE under conn.sendLock
            synchronized (conn.sendLock) {
                BufferedEvent buffered;
                while ((buffered = conn.buffer.poll()) != null) {
                    if (buffered.sequenceNo != null) {
                        if (buffered.sequenceNo > conn.lastSentSeq) {
                            sendRaw(conn.session, buffered.json);
                            conn.lastSentSeq = buffered.sequenceNo;
                        }
                    } else {
                        sendRaw(conn.session, buffered.json);
                    }
                }
                conn.replaying = false;

                sendRaw(conn.session, toJson(Map.of(
                        "type", "sync_complete",
                        "matchId", matchSlug,
                        "boundarySeq", Math.max(boundarySeq, conn.lastSentSeq),
                        "replayedCount", replayedCount,
                        "timestamp", Instant.now().toString()
                )));
            }
        } catch (Exception ex) {
            log.warn("WebSocket replay failed for session {}: {}", session.getId(), ex.getMessage());
            unregister(session);
            closeQuietly(session);
        }
    }

    public void unregister(WebSocketSession session) {
        ClientConnection conn = sessionIndex.remove(session.getId());
        if (conn != null) {
            Set<ClientConnection> set = matchSessions.get(conn.matchId);
            if (set != null) {
                set.remove(conn);
                if (set.isEmpty()) {
                    matchSessions.remove(conn.matchId);
                }
            }
        }
    }

    public void broadcastEvent(Long matchId, Long sequenceNo, String jsonPayload) {
        Set<ClientConnection> set = matchSessions.get(matchId);
        if (set == null || set.isEmpty()) {
            return;
        }
        List<WebSocketSession> deadSessions = new ArrayList<>();
        for (ClientConnection conn : set) {
            if (!conn.session.isOpen()) {
                deadSessions.add(conn.session);
                continue;
            }
            try {
                synchronized (conn.sendLock) {
                    if (conn.replaying) {
                        conn.buffer.add(new BufferedEvent(sequenceNo, jsonPayload));
                    } else if (sequenceNo != null) {
                        if (sequenceNo > conn.lastSentSeq) {
                            sendRaw(conn.session, jsonPayload);
                            conn.lastSentSeq = sequenceNo;
                        }
                    } else {
                        sendRaw(conn.session, jsonPayload);
                    }
                }
            } catch (IOException ex) {
                deadSessions.add(conn.session);
            }
        }
        for (WebSocketSession dead : deadSessions) {
            unregister(dead);
            closeQuietly(dead);
        }
    }

    public int getActiveConnectionCount() {
        return sessionIndex.size();
    }

    public int getMatchConnectionCount(Long matchId) {
        Set<ClientConnection> set = matchSessions.get(matchId);
        return set == null ? 0 : set.size();
    }

    private Map<String, Object> buildReplayBallPayload(
            BallEvent b,
            String matchSlug,
            int totalRuns,
            int wickets,
            int legalBalls,
            MatchInnings inn) {
        String overs = (legalBalls / 6) + "." + (legalBalls % 6);
        double rr = legalBalls == 0 ? 0.0 : Math.round((totalRuns * 6.0 / legalBalls) * 100.0) / 100.0;

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("type", "ball");
        map.put("replayed", true);
        map.put("matchId", matchSlug);
        map.put("numericMatchId", b.getMatch().getId());
        map.put("inningsId", b.getInnings().getId());
        map.put("innings", b.getInnings().getInningsNumber());
        map.put("seq", b.getSequenceNo());
        map.put("sequenceNo", b.getSequenceNo());
        map.put("over", b.getOverNumber().intValue());
        map.put("overNumber", b.getOverNumber().intValue());
        map.put("ball", b.getDeliveryInOver().intValue());
        map.put("deliveryInOver", b.getDeliveryInOver().intValue());
        map.put("runs", b.getTotalRuns().intValue());
        map.put("batterRuns", b.getBatterRuns().intValue());
        map.put("extras", b.getExtras().intValue());
        map.put("extraType", b.getExtraType() != null ? b.getExtraType().name() : "NONE");
        map.put("legalDelivery", Boolean.TRUE.equals(b.getLegalDelivery()));
        map.put("wicket", Boolean.TRUE.equals(b.getWicket()));
        map.put("wicketType", b.getWicketType() != null ? b.getWicketType().name() : null);
        map.put("strikerName", b.getStriker() != null ? b.getStriker().getFullName() : null);
        map.put("nonStrikerName", b.getNonStriker() != null ? b.getNonStriker().getFullName() : null);
        map.put("bowlerName", b.getBowler() != null ? b.getBowler().getFullName() : null);
        map.put("dismissedPlayerName", b.getDismissedPlayer() != null ? b.getDismissedPlayer().getFullName() : null);
        map.put("totalRuns", totalRuns);
        map.put("wickets", wickets);
        map.put("legalBalls", legalBalls);
        map.put("overs", overs);
        map.put("runRate", rr);
        map.put("targetRuns", inn != null ? inn.getTargetRuns() : null);
        map.put("timestamp", b.getCreatedAt().toString());
        return map;
    }

    private String toJson(Object value) {
        return objectMapper.writeValueAsString(value);
    }

    private void sendRaw(WebSocketSession session, String json) throws IOException {
        if (session.isOpen()) {
            session.sendMessage(new TextMessage(json));
        }
    }

    private void sendRawSafely(WebSocketSession session, String json) {
        try {
            sendRaw(session, json);
        } catch (IOException ignored) {
        }
    }

    private void closeQuietly(WebSocketSession session) {
        try {
            if (session.isOpen()) session.close();
        } catch (IOException ignored) {
        }
    }

    private static final class ClientConnection {
        final WebSocketSession session;
        final Long matchId;
        final String matchSlug;
        final Object sendLock = new Object();
        final Queue<BufferedEvent> buffer = new ConcurrentLinkedQueue<>();
        volatile boolean replaying = true;
        long lastSentSeq;

        ClientConnection(WebSocketSession session, Long matchId, String matchSlug, long sinceSeq) {
            this.session = session;
            this.matchId = matchId;
            this.matchSlug = matchSlug;
            this.lastSentSeq = sinceSeq;
        }
    }

    private record BufferedEvent(Long sequenceNo, String json) {
    }
}
