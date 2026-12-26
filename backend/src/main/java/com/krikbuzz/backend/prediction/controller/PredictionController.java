package com.krikbuzz.backend.prediction.controller;

import com.krikbuzz.backend.leaderboard.service.LeaderboardService;
import com.krikbuzz.backend.prediction.dto.PredictionDtos.*;
import com.krikbuzz.backend.prediction.service.PredictionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PredictionController {

    private final PredictionService predictionService;
    private final LeaderboardService leaderboardService;

    public PredictionController(
            PredictionService predictionService,
            LeaderboardService leaderboardService) {
        this.predictionService = predictionService;
        this.leaderboardService = leaderboardService;
    }

    @PostMapping("/matches/{matchKey}/predictions")
    @ResponseStatus(HttpStatus.CREATED)
    public PredictionResponse submitPrediction(
            @PathVariable String matchKey,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PredictionRequest request) {
        Long userId = extractUserId(jwt);
        return predictionService.submitPrediction(matchKey, userId, request);
    }

    @GetMapping("/matches/{matchKey}/predictions/state")
    public PredictionStateResponse getPredictionState(@PathVariable String matchKey) {
        return predictionService.getPredictionState(matchKey);
    }

    @GetMapping("/matches/{matchKey}/predictions/me")
    public List<PredictionResponse> getMyMatchPredictions(
            @PathVariable String matchKey,
            @AuthenticationPrincipal Jwt jwt) {
        Long userId = extractUserId(jwt);
        return predictionService.getUserPredictionsForMatch(matchKey, userId);
    }

    @GetMapping("/matches/{matchKey}/leaderboard")
    public List<LeaderboardEntry> getLeaderboard(@PathVariable String matchKey) {
        return leaderboardService.getMatchLeaderboard(matchKey);
    }

    @GetMapping("/users/me/predictions")
    public List<PredictionResponse> getAllMyPredictions(@AuthenticationPrincipal Jwt jwt) {
        return predictionService.getAllUserPredictions(extractUserId(jwt));
    }

    @GetMapping("/users/me/leaderboard-position")
    public Map<String, Object> getMyLeaderboardPosition(
            @RequestParam(defaultValue = "demo") String matchId,
            @AuthenticationPrincipal Jwt jwt) {
        LeaderboardEntry entry = leaderboardService.getUserPosition(matchId, extractUserId(jwt));
        if (entry == null) {
            return Map.of("matchId", matchId, "ranked", false);
        }
        return Map.of("matchId", matchId, "ranked", true, "position", entry);
    }

    private Long extractUserId(Jwt jwt) {
        Object raw = jwt.getClaim("userId");
        if (raw instanceof Number n) return n.longValue();
        return Long.parseLong(String.valueOf(raw));
    }
}
