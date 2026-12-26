package com.krikbuzz.backend.admin.controller;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.repository.AiReviewConversationRepository;
import com.krikbuzz.backend.ai.repository.CommentaryRepository;
import com.krikbuzz.backend.ai.repository.ViewpointPredictionRepository;
import com.krikbuzz.backend.chat.repository.ChatMessageRepository;
import com.krikbuzz.backend.chat.service.ChatService;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.prediction.repository.PredictionRepository;
import com.krikbuzz.backend.simulator.BallSimulatorService;
import com.krikbuzz.backend.user.repository.UserRepository;
import com.krikbuzz.backend.websocket.MatchWebSocketHub;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AdminController {

    private final BallSimulatorService simulatorService;
    private final MatchWebSocketHub webSocketHub;
    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final PredictionRepository predictionRepository;
    private final ChatMessageRepository chatRepository;
    private final ChatService chatService;
    private final CommentaryRepository commentaryRepository;
    private final AiReviewConversationRepository reviewConversationRepository;
    private final ViewpointPredictionRepository viewpointRepository;
    private final LlmClientService llmClient;

    public AdminController(
            BallSimulatorService simulatorService,
            MatchWebSocketHub webSocketHub,
            UserRepository userRepository,
            MatchRepository matchRepository,
            BallRepository ballRepository,
            PredictionRepository predictionRepository,
            ChatMessageRepository chatRepository,
            ChatService chatService,
            CommentaryRepository commentaryRepository,
            AiReviewConversationRepository reviewConversationRepository,
            ViewpointPredictionRepository viewpointRepository,
            LlmClientService llmClient) {
        this.simulatorService = simulatorService;
        this.webSocketHub = webSocketHub;
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
        this.predictionRepository = predictionRepository;
        this.chatRepository = chatRepository;
        this.chatService = chatService;
        this.commentaryRepository = commentaryRepository;
        this.reviewConversationRepository = reviewConversationRepository;
        this.viewpointRepository = viewpointRepository;
        this.llmClient = llmClient;
    }

    @GetMapping("/admin/access-check")
    public Map<String, String> adminAccessCheck() {
        return Map.of("message", "Admin access granted", "role", "ADMIN");
    }

    @PostMapping("/matches/{matchKey}/simulate")
    public Map<String, Object> startSimulation(@PathVariable String matchKey) {
        Map<String, Object> status = simulatorService.start(matchKey);
        Map<String, Object> res = new LinkedHashMap<>(status);
        res.put("matchId", matchKey);
        res.put("message", "Simulation active");
        return res;
    }

    @PostMapping("/matches/{matchKey}/simulate/stop")
    public Map<String, Object> stopSimulation(@PathVariable String matchKey) {
        Map<String, Object> status = simulatorService.stop();
        Map<String, Object> res = new LinkedHashMap<>(status);
        res.put("matchId", matchKey);
        res.put("message", "Simulation paused");
        return res;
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
}
