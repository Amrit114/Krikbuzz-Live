package com.krikbuzz.backend.cricket.ball.controller;

import com.krikbuzz.backend.cricket.ball.dto.BallRequest;
import com.krikbuzz.backend.cricket.ball.dto.BallResponse;
import com.krikbuzz.backend.cricket.ball.service.BallService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class BallController {

    private final BallService ballService;

    public BallController(BallService ballService) {
        this.ballService = ballService;
    }

    @PostMapping("/innings/{inningsId}/balls")
    @ResponseStatus(HttpStatus.CREATED)
    public BallResponse recordBall(
            @PathVariable Long inningsId,
            @Valid @RequestBody BallRequest request) {
        return ballService.recordBall(inningsId, request);
    }

    /**
     * Mandatory contract: GET /api/matches/{id}/balls?since={seq} -> { "balls": [...] }
     */
    @GetMapping("/matches/{matchKey}/balls")
    public Map<String, Object> getMatchBalls(
            @PathVariable String matchKey,
            @RequestParam(required = false) Long since) {
        List<BallResponse> balls = ballService.getMatchBalls(matchKey, since);
        Map<String, Object> envelope = new LinkedHashMap<>();
        envelope.put("matchId", matchKey);
        envelope.put("since", since == null ? 0 : since);
        envelope.put("count", balls.size());
        envelope.put("balls", balls);
        return envelope;
    }

    @GetMapping("/innings/{inningsId}/balls")
    public List<BallResponse> getInningsBalls(@PathVariable Long inningsId) {
        return ballService.getInningsBalls(inningsId);
    }
}
