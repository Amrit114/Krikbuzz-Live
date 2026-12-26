package com.krikbuzz.backend.ai.moderation;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.common.exception.ModerationRejectedException;
import com.krikbuzz.backend.common.exception.ModerationUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class ChatModerationService {

    private static final List<Pattern> BLOCKED_PATTERNS = List.of(
            Pattern.compile("\\b(idiot|stupid|moron|loser|bastard|asshole|fuck|fucking|shit|bitch|slut|whore|dick|cunt|retard|scum|trash)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(kill\\s+yourself|kys|i\\s+will\\s+kill|die\\s+now|bomb\\s+threat|hate\\s+crime)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(match\\s+fix|fixed\\s+match|buy\\s+crypto|free\\s+money|click\\s+here|betting\\s+scam)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("(.)\\1{9,}"), // excessive character spam
            Pattern.compile("(?i)(https?://\\S+.*){2,}") // multi-link spam
    );

    private final LlmClientService llmClient;
    private final boolean failClosed;

    public ChatModerationService(
            LlmClientService llmClient,
            @Value("${app.ai.fail-closed-moderation:true}") boolean failClosed) {
        this.llmClient = llmClient;
        this.failClosed = failClosed;
    }

    public ModerationDecision evaluate(String text) {
        if (text == null || text.isBlank()) {
            throw new ModerationRejectedException("Message cannot be empty", "EMPTY_MESSAGE");
        }

        // Layer 1: deterministic fast rule-based filter
        for (Pattern pattern : BLOCKED_PATTERNS) {
            if (pattern.matcher(text).find()) {
                return ModerationDecision.rejected("RULE_FILTER", "Message contains abusive, hateful, or spam content.");
            }
        }

        // Layer 2: optional contextual LLM moderation
        if (llmClient.isConfigured()) {
            String systemPrompt = """
                    You are a strict live-sports chat safety moderator.
                    Classify the user message as either SAFE or UNSAFE.
                    UNSAFE includes insults, harassment, hate speech, threats, profanity, slurs, scams, or spam.
                    Friendly cricket banter like "What a six!", "Come on India!", "Great bowling!" is SAFE.
                    Respond with EXACTLY one line: either "SAFE" or "UNSAFE: <short reason>".
                    """;
            Optional<String> result = llmClient.generateText(systemPrompt, text);
            if (result.isEmpty()) {
                if (failClosed) {
                    throw new ModerationUnavailableException(
                            "Chat moderation service is temporarily unavailable. Message was not published."
                    );
                }
                return ModerationDecision.approved("RULE_ONLY_FALLBACK");
            }
            String verdict = result.get().trim();
            if (verdict.toUpperCase().startsWith("UNSAFE")) {
                String reason = verdict.contains(":") ? verdict.substring(verdict.indexOf(':') + 1).trim() : "Policy violation";
                return ModerationDecision.rejected("LLM_MODERATION", reason);
            }
            return ModerationDecision.approved("LLM_APPROVED");
        }

        return ModerationDecision.approved("RULE_APPROVED");
    }

    public record ModerationDecision(boolean allowed, String layer, String reason) {
        public static ModerationDecision approved(String layer) {
            return new ModerationDecision(true, layer, null);
        }
        public static ModerationDecision rejected(String layer, String reason) {
            return new ModerationDecision(false, layer, reason);
        }
    }
}
