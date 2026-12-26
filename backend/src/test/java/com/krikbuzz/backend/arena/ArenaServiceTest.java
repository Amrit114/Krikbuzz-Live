package com.krikbuzz.backend.arena;

import com.krikbuzz.backend.arena.service.ArenaService;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ArenaServiceTest {

    @Test
    void classifiesNextBallOutcomesAccurately() {
        assertEquals("WICKET", ArenaService.classifyBallOutcome(0, ExtraType.NONE, true));
        assertEquals("EXTRA", ArenaService.classifyBallOutcome(0, ExtraType.WIDE, false));
        assertEquals("EXTRA", ArenaService.classifyBallOutcome(4, ExtraType.NO_BALL, false));
        assertEquals("DOT", ArenaService.classifyBallOutcome(0, ExtraType.NONE, false));
        assertEquals("ONE", ArenaService.classifyBallOutcome(1, ExtraType.NONE, false));
        assertEquals("TWO_THREE", ArenaService.classifyBallOutcome(2, ExtraType.NONE, false));
        assertEquals("TWO_THREE", ArenaService.classifyBallOutcome(3, ExtraType.NONE, false));
        assertEquals("FOUR", ArenaService.classifyBallOutcome(4, ExtraType.NONE, false));
        assertEquals("SIX", ArenaService.classifyBallOutcome(6, ExtraType.NONE, false));
    }

    @Test
    void awardsWeightedEntertainmentPointsForRareEvents() {
        assertEquals(25, ArenaService.pointsForBallOutcome("WICKET"));
        assertEquals(25, ArenaService.pointsForBallOutcome("SIX"));
        assertEquals(15, ArenaService.pointsForBallOutcome("FOUR"));
        assertEquals(15, ArenaService.pointsForBallOutcome("EXTRA"));
        assertEquals(12, ArenaService.pointsForBallOutcome("TWO_THREE"));
        assertEquals(8, ArenaService.pointsForBallOutcome("DOT"));
    }
}
