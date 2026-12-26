package com.krikbuzz.backend.ai;

import com.krikbuzz.backend.ai.assistant.QuestionClassifier;
import com.krikbuzz.backend.ai.assistant.QuestionClassifier.Intent;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class QuestionClassifierTest {

    private final QuestionClassifier classifier = new QuestionClassifier();

    @Test
    void mapsStatsQuestionsAndRefusesUnsupportedOnes() {
        assertEquals(Intent.TOP_SCORER, classifier.classify("Who is the top scorer?"));
        assertEquals(Intent.MOST_SIXES, classifier.classify("Which batter hit the most sixes?"));
        assertEquals(Intent.LAST_OVER, classifier.classify("How many runs did the last over produce?"));
        assertEquals(Intent.RUN_RATE, classifier.classify("What is the current run rate?"));
        assertEquals(Intent.WICKETS, classifier.classify("How many wickets have fallen?"));
        assertEquals(Intent.BEST_BOWLER, classifier.classify("Who is the best bowler?"));
        assertEquals(Intent.PREVIOUS_MATCHES, classifier.classify("Show head to head history"));
        assertEquals(Intent.OUT_OF_SCOPE, classifier.classify("Who will win the next World Cup?"));
    }
}
