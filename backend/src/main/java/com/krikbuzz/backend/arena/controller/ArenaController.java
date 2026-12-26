package com.krikbuzz.backend.arena.controller;

import com.krikbuzz.backend.arena.entity.BallPrediction;
import com.krikbuzz.backend.arena.service.ArenaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/arena")
public class ArenaController {

    private final ArenaService arenaService;

    public ArenaController(ArenaService arenaService) {
        this.arenaService = arenaService;
    }

    public record CreateRoomRequest(boolean isPrivate, @Min(1) @Max(5) int maxWickets) {}
    public record RoleChoiceRequest(@NotBlank String choice) {}
    public record PlayTurnRequest(@Min(1) @Max(6) int number) {}
    public record QuizStartRequest(String difficulty) {}
    public record QuizAnswerRequest(@NotNull Long questionId, @NotBlank String selectedOption) {}
    public record NextBallRequest(String matchKey, @NotBlank String outcome) {}
    public record ChallengeAnswerRequest(@NotNull Long matchId, @NotBlank String answer) {}

    // Hand Cricket Multiplayer
    @PostMapping("/hand-cricket/rooms")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createRoom(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateRoomRequest req) {
        return arenaService.createRoom(uid(jwt), req.isPrivate(), req.maxWickets());
    }

    @PostMapping("/hand-cricket/quick-match")
    public Map<String, Object> quickMatch(@AuthenticationPrincipal Jwt jwt) {
        return arenaService.quickMatch(uid(jwt));
    }

    @GetMapping("/hand-cricket/rooms")
    public List<Map<String, Object>> listOpenRooms(@AuthenticationPrincipal Jwt jwt) {
        return arenaService.listOpenRooms(uid(jwt));
    }

    @GetMapping("/hand-cricket/rooms/{code}")
    public Map<String, Object> getRoom(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return arenaService.getRoom(uid(jwt), code);
    }

    @PostMapping("/hand-cricket/rooms/{code}/join")
    public Map<String, Object> joinRoom(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return arenaService.joinRoom(uid(jwt), code);
    }

    @PostMapping("/hand-cricket/rooms/{code}/toss")
    public Map<String, Object> chooseRole(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody RoleChoiceRequest req) {
        return arenaService.chooseInningsRole(uid(jwt), code, req.choice());
    }

    @PostMapping("/hand-cricket/rooms/{code}/play")
    public Map<String, Object> playTurn(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody PlayTurnRequest req) {
        return arenaService.playTurn(uid(jwt), code, req.number());
    }

    @PostMapping("/hand-cricket/rooms/{code}/rematch")
    public Map<String, Object> rematch(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return arenaService.rematch(uid(jwt), code);
    }

    // Quiz Battle
    @PostMapping("/quiz/start")
    public Map<String, Object> startQuiz(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) QuizStartRequest req) {
        return arenaService.startQuiz(uid(jwt), req != null ? req.difficulty() : "EASY");
    }

    @PostMapping("/quiz/{quizMatchId}/answer")
    public Map<String, Object> answerQuiz(@AuthenticationPrincipal Jwt jwt, @PathVariable Long quizMatchId, @Valid @RequestBody QuizAnswerRequest req) {
        return arenaService.submitQuizAnswer(uid(jwt), quizMatchId, req.questionId(), req.selectedOption());
    }

    // Predict the Next Ball (entertainment mini-game)
    @PostMapping("/next-ball/predict")
    @ResponseStatus(HttpStatus.CREATED)
    public BallPrediction predictNextBall(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody NextBallRequest req) {
        return arenaService.submitNextBallPrediction(uid(jwt), req.matchKey() != null ? req.matchKey() : "demo", req.outcome());
    }

    @GetMapping("/next-ball/me")
    public List<BallPrediction> myNextBallPredictions(@AuthenticationPrincipal Jwt jwt) {
        return arenaService.myNextBallPredictions(uid(jwt));
    }

    // Cricket Challenge (stored completed matches)
    @GetMapping("/challenge/question")
    public Map<String, Object> getChallenge() {
        return arenaService.getChallenge();
    }

    @PostMapping("/challenge/check")
    public Map<String, Object> checkChallenge(@Valid @RequestBody ChallengeAnswerRequest req) {
        return arenaService.checkChallenge(req.matchId(), req.answer());
    }

    // Arena Leaderboard & History
    @GetMapping("/leaderboard")
    public List<Map<String, Object>> leaderboard() {
        return arenaService.arenaLeaderboard();
    }

    @GetMapping("/history")
    public Map<String, Object> history(@AuthenticationPrincipal Jwt jwt) {
        return arenaService.userArenaHistory(uid(jwt));
    }

    private Long uid(Jwt jwt) {
        return ((Number) jwt.getClaim("userId")).longValue();
    }
}
