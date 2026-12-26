package com.krikbuzz.backend.prediction;

import com.krikbuzz.backend.prediction.service.PredictionService;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class PredictionServiceTest {

    @Test
    void calculatesFullTenThreeZeroScoringMatrix() {
        // 0-5 predicted
        assertEquals(10, PredictionService.calculatePoints("0-5", 0));
        assertEquals(10, PredictionService.calculatePoints("0-5", 5));
        assertEquals(3, PredictionService.calculatePoints("0-5", 6));
        assertEquals(3, PredictionService.calculatePoints("0-5", 10));
        assertEquals(0, PredictionService.calculatePoints("0-5", 11));
        assertEquals(0, PredictionService.calculatePoints("0-5", 24));

        // 6-10 predicted
        assertEquals(3, PredictionService.calculatePoints("6-10", 4));
        assertEquals(10, PredictionService.calculatePoints("6-10", 9));
        assertEquals(3, PredictionService.calculatePoints("6-10", 14));

        // 11+ predicted
        assertEquals(0, PredictionService.calculatePoints("11+", 3));
        assertEquals(3, PredictionService.calculatePoints("11+", 8));
        assertEquals(10, PredictionService.calculatePoints("11+", 15));
    }

    @Test
    void normalizesBucketsAndRejectsInvalidOnes() {
        assertEquals("0-5", PredictionService.normalizeBucket("0–5"));
        assertEquals("6-10", PredictionService.normalizeBucket("6 - 10"));
        assertEquals("11+", PredictionService.normalizeBucket("HIGH"));
        assertThrows(ResponseStatusException.class, () -> PredictionService.normalizeBucket("20-30"));
    }
}
