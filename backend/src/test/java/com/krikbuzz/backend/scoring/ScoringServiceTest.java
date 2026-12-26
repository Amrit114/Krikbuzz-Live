package com.krikbuzz.backend.scoring;

import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.scoring.service.ScoringService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ScoringServiceTest {

    @Test
    void formatsOversFromLegalBallsOnly() {
        assertEquals("0.0", ScoringService.formatOvers(0));
        assertEquals("0.5", ScoringService.formatOvers(5));
        assertEquals("1.0", ScoringService.formatOvers(6));
        assertEquals("1.4", ScoringService.formatOvers(10));
        assertEquals("15.2", ScoringService.formatOvers(92));
    }

    @Test
    void computesRunRateFromLegalBallsNotDecimalOvers() {
        assertEquals(0.0, ScoringService.calculateRunRate(10, 0));
        assertEquals(8.0, ScoringService.calculateRunRate(120, 90));
        assertEquals(9.59, ScoringService.calculateRunRate(147, 92));
    }

    @Test
    void formatsDeliverySymbolsAccurately() {
        BallEvent dot = new BallEvent();
        dot.setExtraType(ExtraType.NONE);
        dot.setTotalRuns((short) 0);
        dot.setWicket(false);
        assertEquals("0", ScoringService.formatBallSymbol(dot));

        BallEvent wide = new BallEvent();
        wide.setExtraType(ExtraType.WIDE);
        wide.setExtras((short) 1);
        wide.setWicket(false);
        assertEquals("Wd", ScoringService.formatBallSymbol(wide));

        BallEvent nb4 = new BallEvent();
        nb4.setExtraType(ExtraType.NO_BALL);
        nb4.setBatterRuns((short) 4);
        nb4.setExtras((short) 1);
        nb4.setWicket(false);
        assertEquals("4+Nb", ScoringService.formatBallSymbol(nb4));

        BallEvent wicket = new BallEvent();
        wicket.setExtraType(ExtraType.NONE);
        wicket.setWicket(true);
        assertEquals("W", ScoringService.formatBallSymbol(wicket));
    }
}
