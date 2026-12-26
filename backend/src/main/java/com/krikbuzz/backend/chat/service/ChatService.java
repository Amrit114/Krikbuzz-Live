package com.krikbuzz.backend.chat.service;

import com.krikbuzz.backend.ai.moderation.ChatModerationService;
import com.krikbuzz.backend.chat.dto.ChatDtos.ChatMessageResponse;
import com.krikbuzz.backend.chat.entity.ChatMessage;
import com.krikbuzz.backend.chat.repository.ChatMessageRepository;
import com.krikbuzz.backend.common.exception.ModerationRejectedException;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import com.krikbuzz.backend.websocket.service.OutboxPublisherService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class ChatService {

    private final ChatMessageRepository chatRepository;
    private final UserRepository userRepository;
    private final MatchResolver matchResolver;
    private final ChatRateLimiter rateLimiter;
    private final ChatModerationService moderationService;
    private final OutboxPublisherService outboxPublisher;
    private final AtomicLong rejectedCounter = new AtomicLong(0);

    public ChatService(
            ChatMessageRepository chatRepository,
            UserRepository userRepository,
            MatchResolver matchResolver,
            ChatRateLimiter rateLimiter,
            ChatModerationService moderationService,
            OutboxPublisherService outboxPublisher) {
        this.chatRepository = chatRepository;
        this.userRepository = userRepository;
        this.matchResolver = matchResolver;
        this.rateLimiter = rateLimiter;
        this.moderationService = moderationService;
        this.outboxPublisher = outboxPublisher;
    }

    @Transactional
    public ChatMessageResponse postMessage(String matchKey, Long userId, String rawText) {
        CricketMatch match = matchResolver.resolve(matchKey);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        String text = rawText == null ? "" : rawText.trim();

        // Rate limit: max 5 messages / 10 seconds per user
        rateLimiter.checkAndRecord(userId);

        // Two-layer moderation: reject with HTTP 422 without saving to chat history or broadcasting
        ChatModerationService.ModerationDecision decision = moderationService.evaluate(text);
        if (!decision.allowed()) {
            rejectedCounter.incrementAndGet();
            // Do NOT publish or expose in approved chat feed
            throw new ModerationRejectedException(
                    "Message rejected by moderation policy: " + decision.reason(),
                    decision.layer() + ": " + decision.reason()
            );
        }

        ChatMessage msg = new ChatMessage();
        msg.setMatchId(match.getId());
        msg.setUserId(userId);
        msg.setDisplayName(user.getDisplayName());
        msg.setMessageText(text);
        msg.setStatus("APPROVED");
        ChatMessage saved = chatRepository.save(msg);

        String slug = match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId());
        ChatMessageResponse response = new ChatMessageResponse(
                saved.getId(), match.getId(), slug, saved.getUserId(),
                saved.getDisplayName(), saved.getMessageText(), saved.getStatus(), saved.getCreatedAt()
        );

        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put("type", "chat");
        ev.put("id", saved.getId());
        ev.put("matchId", slug);
        ev.put("userId", saved.getUserId());
        ev.put("username", saved.getDisplayName());
        ev.put("text", saved.getMessageText());
        ev.put("status", saved.getStatus());
        ev.put("timestamp", saved.getCreatedAt().toString());
        outboxPublisher.recordAndPublishAfterCommit(match.getId(), "chat", null, ev);

        return response;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        String slug = match.getSlug() != null ? match.getSlug() : String.valueOf(match.getId());
        List<ChatMessage> list = new ArrayList<>(
                chatRepository.findTop100ByMatchIdAndStatusOrderByCreatedAtDesc(match.getId(), "APPROVED")
        );
        Collections.reverse(list);
        return list.stream()
                .map(m -> new ChatMessageResponse(
                        m.getId(), m.getMatchId(), slug, m.getUserId(),
                        m.getDisplayName(), m.getMessageText(), m.getStatus(), m.getCreatedAt()
                ))
                .toList();
    }

    public long getRejectedCount() {
        return rejectedCounter.get() + chatRepository.countByStatus("REJECTED");
    }
}
