package com.krikbuzz.backend.ai;

import com.krikbuzz.backend.ai.assistant.MatchAssistantService;
import com.krikbuzz.backend.ai.assistant.QuestionClassifier;
import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.commentary.CommentaryService;
import com.krikbuzz.backend.ai.commentary.CommentaryService.BallCommentaryInput;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class AiGroundingAndCommentaryTest {

    @Test
    void askTheMatchRefusesOutOfScopeQuestionsWithoutCallingLlm() {
        CricketMatch demo = new CricketMatch();
        demo.setId(1L);
        demo.setSlug("demo");

        MatchResolver resolver = new MatchResolver(null) {
            @Override
            public CricketMatch resolve(String matchKey) {
                return demo;
            }
        };

        AtomicBoolean llmCalled = new AtomicBoolean(false);
        LlmClientService llm = new LlmClientService("", "gemini-2.0-flash", 2000, new ObjectMapper()) {
            @Override
            public boolean isConfigured() {
                llmCalled.set(true);
                return false;
            }

            @Override
            public Optional<String> generateText(String systemPrompt, String userPrompt) {
                llmCalled.set(true);
                return Optional.of("should never be called");
            }
        };

        MatchAssistantService service = new MatchAssistantService(
                new QuestionClassifier(), resolver, null, null, llm
        );
        var res = service.ask("demo", "Who will win the next World Cup?");

        assertEquals("OUT_OF_SCOPE", res.intent());
        assertEquals("GROUNDED_REFUSAL", res.source());
        assertTrue(res.grounded());
        assertFalse(llmCalled.get(), "LLM must never be invoked for out-of-scope questions");
    }

    @Test
    void fallbackCommentaryReflectsOnlySuppliedDeliveryData() {
        CommentaryService svc = new CommentaryService(
                null,
                null,
                new LlmClientService("", "gemini-2.0-flash", 2000, new ObjectMapper()),
                null
        );

        String sixLine = svc.buildFallbackCommentary(new BallCommentaryInput(
                10L, 1L, "demo", 15L, 1, 3, 2, "Virat Kohli", "Pat Cummins",
                6, 0, 6, "NONE", false, null, null
        ));
        assertTrue(sixLine.contains("SIX!"));
        assertTrue(sixLine.contains("Virat Kohli"));
        assertTrue(sixLine.contains("Pat Cummins"));
        assertTrue(sixLine.contains("3.2"));

        String wktLine = svc.buildFallbackCommentary(new BallCommentaryInput(
                11L, 1L, "demo", 16L, 1, 3, 3, "Virat Kohli", "Pat Cummins",
                0, 0, 0, "NONE", true, "CAUGHT", "Virat Kohli"
        ));
        assertTrue(wktLine.contains("WICKET!"));
        assertTrue(wktLine.contains("caught"));
    }
}
