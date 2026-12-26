package com.krikbuzz.backend.chat.service;

import com.krikbuzz.backend.common.exception.RateLimitExceededException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window per-user rate limiter (default: max 5 messages per 10 seconds).
 * In multi-instance production deployments with Redis enabled, replace or back
 * this bean with an atomic Redis Lua script implementing the same interface.
 */
@Service
public class ChatRateLimiter {

    private final int maxMessages;
    private final long windowMs;
    private final ConcurrentHashMap<Long, Deque<Long>> userTimestamps = new ConcurrentHashMap<>();

    public ChatRateLimiter(
            @Value("${app.chat.max-messages-per-window:5}") int maxMessages,
            @Value("${app.chat.window-seconds:10}") long windowSeconds) {
        this.maxMessages = maxMessages;
        this.windowMs = windowSeconds * 1000L;
    }

    public void checkAndRecord(Long userId) {
        checkAndRecordAt(userId, System.currentTimeMillis());
    }

    public void checkAndRecordAt(Long userId, long nowMs) {
        Deque<Long> window = userTimestamps.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (window) {
            long cutoff = nowMs - windowMs;
            while (!window.isEmpty() && window.peekFirst() <= cutoff) {
                window.pollFirst();
            }
            if (window.size() >= maxMessages) {
                long oldest = window.peekFirst();
                long retrySec = Math.max(1L, (long) Math.ceil((oldest + windowMs - nowMs) / 1000.0));
                throw new RateLimitExceededException(
                        "Rate limit exceeded: max " + maxMessages + " messages per " + (windowMs / 1000) + " seconds.",
                        retrySec
                );
            }
            window.addLast(nowMs);
        }
    }
}
