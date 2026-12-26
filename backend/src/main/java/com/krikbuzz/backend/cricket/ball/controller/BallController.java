package com.krikbuzz.backend.cricket.ball.controller;

import com.krikbuzz.backend.cricket.ball.dto.BallRequest;
import com.krikbuzz.backend.cricket.ball.dto.BallResponse;
import com.krikbuzz.backend.cricket.ball.service.BallService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @GetMapping("/matches/{matchKey}/balls")
    public List<BallResponse> getMatchBalls(
            @PathVariable String matchKey,
            @RequestParam(required = false) Long since) {
        return ballService.getMatchBalls(matchKey, since);
    }

    @GetMapping("/innings/{inningsId}/balls")
    public List<BallResponse> getInningsBalls(@PathVariable Long inningsId) {
        return ballService.getInningsBalls(inningsId);
    }
}
