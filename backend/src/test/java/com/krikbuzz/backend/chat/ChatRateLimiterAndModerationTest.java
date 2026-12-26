package com.krikbuzz.backend.chat;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.moderation.ChatModerationService;
import com.krikbuzz.backend.chat.service.ChatRateLimiter;
import com.krikbuzz.backend.common.exception.RateLimitExceededException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class ChatRateLimiterAndModerationTest {

    @Test
    void allowsFiveMessagesInTenSecondsAndRejectsSixth() {
        ChatRateLimiter limiter = new ChatRateLimiter(5, 10);
        long t0 = 100_000L;
        for (int i = 0; i < 5; i++) {
            assertDoesNotThrow(() -> limiter.checkAndRecordAt(42L, t0 + 100));
        }
        assertThrows(RateLimitExceededException.class, () -> limiter.checkAndRecordAt(42L, t0 + 500));
        // Another user is unaffected
        assertDoesNotThrow(() -> limiter.checkAndRecordAt(99L, t0 + 500));
        // After window expires, user 42 can send again
        assertDoesNotThrow(() -> limiter.checkAndRecordAt(42L, t0 + 10_200));
    }

    @Test
    void blocksAbusiveMessagesAndAllowsCricketBanter() {
        LlmClientService offlineLlm = new LlmClientService("", "gemini-2.0-flash", 2000, new ObjectMapper());
        ChatModerationService mod = new ChatModerationService(offlineLlm, true);

        assertTrue(mod.evaluate("What a massive six by India!").allowed());
        assertTrue(mod.evaluate("Great bowling in the powerplay").allowed());
        assertFalse(mod.evaluate("You are a complete idiot").allowed());
        assertFalse(mod.evaluate("Buy crypto free money click here").allowed());
    }
}
