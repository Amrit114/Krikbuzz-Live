package com.krikbuzz.backend.websocket.service;

import com.krikbuzz.backend.websocket.MatchWebSocketHub;
import com.krikbuzz.backend.websocket.entity.OutboxEvent;
import com.krikbuzz.backend.websocket.repository.OutboxEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class OutboxPublisherService {

    private static final Logger log = LoggerFactory.getLogger(OutboxPublisherService.class);

    private final OutboxEventRepository outboxEventRepository;
    private final MatchWebSocketHub hub;
    private final ObjectMapper objectMapper;

    public OutboxPublisherService(
            OutboxEventRepository outboxEventRepository,
            MatchWebSocketHub hub,
            ObjectMapper objectMapper) {
        this.outboxEventRepository = outboxEventRepository;
        this.hub = hub;
        this.objectMapper = objectMapper;
    }

    /**
     * Records an event in the transactional outbox inside the caller's DB transaction
     * and dispatches it immediately AFTER commit so fans never receive uncommitted events.
     */
    public void recordAndPublishAfterCommit(Long matchId, String eventType, Long sequenceNo, Map<String, Object> payload) {
        String json = objectMapper.writeValueAsString(payload);
        OutboxEvent event = new OutboxEvent();
        event.setMatchId(matchId);
        event.setEventType(eventType);
        event.setSequenceNo(sequenceNo);
        event.setPayloadJson(json);
        event.setStatus("PENDING");
        OutboxEvent saved = outboxEventRepository.save(event);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publishSingle(saved.getId(), matchId, sequenceNo, json);
                }
            });
        } else {
            publishSingle(saved.getId(), matchId, sequenceNo, json);
        }
    }

    /**
     * Direct transient broadcast (used for already-persisted records outside a new outbox row).
     */
    public void broadcastDirect(Long matchId, Long sequenceNo, Map<String, Object> payload) {
        String json = objectMapper.writeValueAsString(payload);
        hub.broadcastEvent(matchId, sequenceNo, json);
    }

    private void publishSingle(Long outboxId, Long matchId, Long sequenceNo, String json) {
        try {
            hub.broadcastEvent(matchId, sequenceNo, json);
            markPublished(outboxId);
        } catch (Exception ex) {
            log.warn("Immediate outbox publish failed for event {}: {}", outboxId, ex.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markPublished(Long outboxId) {
        outboxEventRepository.findById(outboxId).ifPresent(ev -> {
            ev.setStatus("PUBLISHED");
            ev.setPublishedAt(Instant.now());
            outboxEventRepository.save(ev);
        });
    }

    @Scheduled(fixedDelay = 5000)
    @Transactional
    public void flushPendingEvents() {
        List<OutboxEvent> pending = outboxEventRepository.findTop100ByStatusOrderByIdAsc("PENDING");
        for (OutboxEvent ev : pending) {
            try {
                hub.broadcastEvent(ev.getMatchId(), ev.getSequenceNo(), ev.getPayloadJson());
                ev.setStatus("PUBLISHED");
                ev.setPublishedAt(Instant.now());
                outboxEventRepository.save(ev);
            } catch (Exception ex) {
                log.debug("Retry outbox event {} deferred: {}", ev.getId(), ex.getMessage());
            }
        }
    }
}
