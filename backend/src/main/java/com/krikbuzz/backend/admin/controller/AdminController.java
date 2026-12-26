package com.krikbuzz.backend.admin.controller;

import com.krikbuzz.backend.admin.entity.AuditLog;
import com.krikbuzz.backend.admin.service.AuditLogService;
import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.repository.AiReviewConversationRepository;
import com.krikbuzz.backend.ai.repository.CommentaryRepository;
import com.krikbuzz.backend.ai.repository.ViewpointPredictionRepository;
import com.krikbuzz.backend.chat.repository.ChatMessageRepository;
import com.krikbuzz.backend.chat.service.ChatService;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;
import com.krikbuzz.backend.prediction.repository.PredictionRepository;
import com.krikbuzz.backend.simulator.BallSimulatorService;
import com.krikbuzz.backend.user.repository.UserRepository;
import com.krikbuzz.backend.websocket.MatchWebSocketHub;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class AdminController {

    private final BallSimulatorService simulatorService;
    private final MatchWebSocketHub webSocketHub;
    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final ChatMessageRepository chatRepository;
    private final ChatService chatService;
    private final CommentaryRepository commentaryRepository;
    private final AiReviewConversationRepository reviewConversationRepository;
    private final ViewpointPredictionRepository viewpointRepository;
    private final LlmClientService llmClient;
    private final AuditLogService auditLogService;

    public AdminController(
            BallSimulatorService simulatorService,
            MatchWebSocketHub webSocketHub,
            UserRepository userRepository,
            MatchRepository matchRepository,
            TeamRepository teamRepository,
            BallRepository ballRepository,
            PredictionRepository predictionRepository,
            ChatMessageRepository chatRepository,
            ChatService chatService,
            CommentaryRepository commentaryRepository,
            AiReviewConversationRepository reviewConversationRepository,
            ViewpointPredictionRepository viewpointRepository,
            LlmClientService llmClient,
            AuditLogService auditLogService) {
        this.simulatorService = simulatorService;
        this.webSocketHub = webSocketHub;
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.ballRepository = ballRepository;
        this.predictionRepository = predictionRepository;
        this.chatRepository = chatRepository;
        this.chatService = chatService;
        this.commentaryRepository = commentaryRepository;
        this.reviewConversationRepository = reviewConversationRepository;
        this.viewpointRepository = viewpointRepository;
        this.llmClient = llmClient;
        this.auditLogService = auditLogService;
    }

    public record VerifiedMatchImportRequest(
            @NotBlank String title,
            @NotNull MatchType matchType,
            @NotBlank String team1Short,
            @NotBlank String team2Short,
            String winnerShort,
            @NotBlank String resultSummary,
            String venue,
            Instant playedAt
    ) {}

    @GetMapping("/admin/access-check")
    public Map<String, String> adminAccessCheck() {
        return Map.of("message", "Admin access granted", "role", "ADMIN");
    }

    @PostMapping("/matches/{matchKey}/simulate")
    public Map<String, Object> startSimulation(@PathVariable String matchKey, @AuthenticationPrincipal Jwt jwt) {
        Map<String, Object> status = simulatorService.start(matchKey);
        auditLogService.record(userId(jwt), email(jwt), "SIMULATOR_START", "MATCH", matchKey, "Started/ticked simulator");
        Map<String, Object> res = new LinkedHashMap<>(status);
        res.put("matchId", matchKey);
        res.put("message", "Simulation active");
        return res;
    }

    @PostMapping("/matches/{matchKey}/simulate/stop")
    public Map<String, Object> stopSimulation(@PathVariable String matchKey, @AuthenticationPrincipal Jwt jwt) {
        Map<String, Object> status = simulatorService.stop();
        auditLogService.record(userId(jwt), email(jwt), "SIMULATOR_PAUSE", "MATCH", matchKey, "Paused simulator");
        Map<String, Object> res = new LinkedHashMap<>(status);
        res.put("matchId", matchKey);
        res.put("message", "Simulation paused");
        return res;
    }

    @PostMapping("/matches/{matchKey}/simulate/reset")
    public Map<String, Object> resetSimulation(@PathVariable String matchKey, @AuthenticationPrincipal Jwt jwt) {
        Map<String, Object> status = simulatorService.resetDemo(matchKey);
        auditLogService.record(userId(jwt), email(jwt), "SIMULATOR_RESET", "MATCH", matchKey,
                "Archived previous match as " + status.get("archivedMatchSlug"));
        Map<String, Object> res = new LinkedHashMap<>(status);
        res.put("matchId", matchKey);
        res.put("message", "Demo match archived and reset cleanly");
        return res;
    }

    @PostMapping("/admin/history/import")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> importVerifiedHistoricalMatch(
            @Valid @RequestBody VerifiedMatchImportRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        Team t1 = findTeam(req.team1Short());
        Team t2 = findTeam(req.team2Short());
        if (t1.getId().equals(t2.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Teams must be different");
        }
        Team winner = (req.winnerShort() != null && !req.winnerShort().isBlank()) ? findTeam(req.winnerShort()) : null;

        CricketMatch m = new CricketMatch();
        m.setSlug("verified-" + t1.getShortName().toLowerCase() + "-" + t2.getShortName().toLowerCase() + "-" + UUID.randomUUID().toString().substring(0, 6));
        m.setTitle(req.title().trim());
        m.setMatchType(req.matchType());
        m.setTeam1(t1);
        m.setTeam2(t2);
        m.setWinnerTeam(winner);
        m.setResultSummary(req.resultSummary().trim());
        m.setVenue(req.venue() != null ? req.venue().trim() : null);
        m.setScheduledAt(req.playedAt() != null ? req.playedAt() : Instant.now());
        m.setStatus(MatchStatus.COMPLETED);
        m.setDemo(false);
        m.setProvenance("VERIFIED_IMPORT");
        CricketMatch saved = matchRepository.save(m);

        auditLogService.record(userId(jwt), email(jwt), "HISTORICAL_MATCH_IMPORTED", "MATCH",
                saved.getSlug(), "Imported verified match: " + saved.getTitle());

        return Map.of(
                "id", saved.getId(),
                "slug", saved.getSlug(),
                "title", saved.getTitle(),
                "provenance", saved.getProvenance(),
                "message", "Verified historical match imported"
        );
    }

    @GetMapping("/admin/dashboard")
    public Map<String, Object> dashboard() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalUsers", userRepository.count());
        data.put("totalMatches", matchRepository.count());
        data.put("liveMatches", matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.LIVE).size());
        data.put("completedMatches", matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED).size());
        data.put("totalBalls", ballRepository.count());
        data.put("totalPredictions", predictionRepository.count());
        data.put("approvedChatMessages", chatRepository.countByStatus("APPROVED"));
        data.put("rejectedChatAttempts", chatService.getRejectedCount());
        data.put("commentaryGenerated", commentaryRepository.count());
        data.put("aiReviewConversations", reviewConversationRepository.count());
        data.put("viewpointPredictions", viewpointRepository.count());
        data.put("activeWebSocketClients", webSocketHub.getActiveConnectionCount());
        data.put("aiProviderConfigured", llmClient.isConfigured());
        data.put("aiModel", llmClient.getModelName());
        data.put("simulator", simulatorService.status());
        return data;
    }

    @GetMapping("/admin/audit-logs")
    public List<AuditLog> auditLogs() {
        return auditLogService.recentLogs();
    }

    @GetMapping("/admin/users")
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream()
                .map(u -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", u.getId());
                    row.put("displayName", u.getDisplayName());
                    row.put("email", u.getEmail());
                    row.put("role", u.getRole().name());
                    row.put("enabled", u.isEnabled());
                    row.put("createdAt", u.getCreatedAt());
                    return row;
                })
                .toList();
    }

    @GetMapping("/admin/moderation")
    public Map<String, Object> moderationOverview() {
        return Map.of(
                "approvedCount", chatRepository.countByStatus("APPROVED"),
                "rejectedCount", chatService.getRejectedCount(),
                "recentApproved", chatRepository.findTop50ByStatusOrderByCreatedAtDesc("APPROVED")
        );
    }

    private Team findTeam(String shortName) {
        return teamRepository.findAll().stream()
                .filter(t -> t.getShortName().equalsIgnoreCase(shortName.trim()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found: " + shortName));
    }

    private Long userId(Jwt jwt) {
        if (jwt == null || jwt.getClaim("userId") == null) return null;
        return ((Number) jwt.getClaim("userId")).longValue();
    }

    private String email(Jwt jwt) {
        return jwt != null ? jwt.getSubject() : "system";
    }
}
