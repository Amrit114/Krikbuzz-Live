package com.krikbuzz.backend.cricket;

import com.krikbuzz.backend.cricket.ball.controller.BallController;
import com.krikbuzz.backend.cricket.ball.dto.BallResponse;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.service.BallService;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class BallControllerContractTest {

    @Test
    void matchBallsEndpointReturnsMandatoryBallsEnvelope() {
        BallResponse sample = new BallResponse(
                1L, 1L, "demo", 1L, (short) 1, 11L, 11L,
                (short) 2, 2, (short) 5, 5,
                10L, "Virat Kohli", 11L, "Rohit Sharma", 20L, "Pat Cummins",
                (short) 4, (short) 0, (short) 4, 4,
                ExtraType.NONE, true, false, null, null, null,
                "FOUR!", Instant.now(), Instant.now().toString()
        );

        BallService ballService = new BallService(null, null, null, null, null, null, null, null, null, null) {
            @Override
            public List<BallResponse> getMatchBalls(String matchKey, Long sinceSeq) {
                assertEquals("demo", matchKey);
                assertEquals(10L, sinceSeq);
                return List.of(sample);
            }
        };

        BallController controller = new BallController(ballService);
        Map<String, Object> body = controller.getMatchBalls("demo", 10L);

        assertEquals("demo", body.get("matchId"));
        assertEquals(10L, body.get("since"));
        assertEquals(1, body.get("count"));
        assertTrue(body.get("balls") instanceof List<?>);
        assertEquals(1, ((List<?>) body.get("balls")).size());
    }
}
