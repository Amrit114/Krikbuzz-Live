package com.krikbuzz.backend.ai.controller;

import com.krikbuzz.backend.ai.assistant.MatchAssistantService;
import com.krikbuzz.backend.ai.assistant.MatchAssistantService.AskRequest;
import com.krikbuzz.backend.ai.assistant.MatchAssistantService.AskResponse;
import com.krikbuzz.backend.ai.commentary.CommentaryService;
import com.krikbuzz.backend.ai.commentary.CommentaryService.CommentaryResponse;
import com.krikbuzz.backend.ai.review.AiReviewHistoryService;
import com.krikbuzz.backend.ai.review.AiReviewHistoryService.*;
import com.krikbuzz.backend.ai.summary.MatchSummaryService;
import com.krikbuzz.backend.ai.summary.MatchSummaryService.MatchSummaryResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AiController {

    private final CommentaryService commentaryService;
    private final MatchAssistantService assistantService;
    private final MatchSummaryService summaryService;
    private final AiReviewHistoryService reviewService;

    public AiController(
            CommentaryService commentaryService,
            MatchAssistantService assistantService,
            MatchSummaryService summaryService,
            AiReviewHistoryService reviewService) {
        this.commentaryService = commentaryService;
        this.assistantService = assistantService;
        this.summaryService = summaryService;
        this.reviewService = reviewService;
    }

    // ---------- Core Match AI ----------

    @PostMapping("/matches/{matchKey}/ask")
    public AskResponse askMatch(
            @PathVariable String matchKey,
            @Valid @RequestBody AskRequest request) {
        return assistantService.ask(matchKey, request.question());
    }

    @GetMapping("/matches/{matchKey}/commentary")
    public List<CommentaryResponse> getCommentary(@PathVariable String matchKey) {
        return commentaryService.getMatchCommentary(matchKey);
    }

    @GetMapping("/matches/{matchKey}/summaries")
    public List<MatchSummaryResponse> getSummaries(@PathVariable String matchKey) {
        return summaryService.getMatchSummaries(matchKey);
    }

    // ---------- Historical Match Archive & Reviews ----------

    @GetMapping("/history/matches")
    public List<HistoricalMatchCard> getHistoricalMatches() {
        return reviewService.getHistoricalMatches();
    }

    @GetMapping("/history/matches/{matchKey}/review")
    public MatchReviewDetailResponse getMatchReview(@PathVariable String matchKey) {
        return reviewService.getMatchReviewDetail(matchKey);
    }

    @GetMapping("/history/head-to-head")
    public HeadToHeadResponse getHeadToHead(
            @RequestParam String team1,
            @RequestParam String team2) {
        return reviewService.getHeadToHead(team1, team2);
    }

    // ---------- Persistent AI Cricket Review Chat ----------

    @PostMapping("/ai-review/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationResponse createConversation(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody(required = false) CreateConversationRequest request) {
        return reviewService.createConversation(extractUserId(jwt), request);
    }

    @GetMapping("/ai-review/conversations")
    public List<ConversationResponse> listConversations(@AuthenticationPrincipal Jwt jwt) {
        return reviewService.listConversations(extractUserId(jwt));
    }

    @GetMapping("/ai-review/conversations/{conversationId}/messages")
    public List<ReviewMessageResponse> getConversationMessages(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long conversationId) {
        return reviewService.getMessages(extractUserId(jwt), conversationId);
    }

    @PostMapping("/ai-review/conversations/{conversationId}/messages")
    public List<ReviewMessageResponse> sendReviewMessage(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long conversationId,
            @Valid @RequestBody SendReviewMessageRequest request) {
        return reviewService.sendMessage(extractUserId(jwt), conversationId, request.content());
    }

    @PatchMapping("/ai-review/conversations/{conversationId}")
    public ConversationResponse renameConversation(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long conversationId,
            @Valid @RequestBody RenameConversationRequest request) {
        return reviewService.renameConversation(extractUserId(jwt), conversationId, request.title());
    }

    @DeleteMapping("/ai-review/conversations/{conversationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteConversation(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long conversationId) {
        reviewService.deleteConversation(extractUserId(jwt), conversationId);
    }

    // ---------- Viewpoint Predictions ----------

    @PostMapping("/ai-review/viewpoints")
    @ResponseStatus(HttpStatus.CREATED)
    public ViewpointResponse submitViewpoint(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ViewpointSubmitRequest request) {
        return reviewService.submitViewpoint(extractUserId(jwt), request);
    }

    @GetMapping("/ai-review/viewpoints/me")
    public List<ViewpointResponse> getMyViewpoints(@AuthenticationPrincipal Jwt jwt) {
        return reviewService.getUserViewpoints(extractUserId(jwt));
    }

    @GetMapping("/ai-review/viewpoints/match/{matchKey}")
    public Map<String, Object> getMatchViewpointConsensus(@PathVariable String matchKey) {
        return reviewService.getMatchViewpointConsensus(matchKey);
    }

    private Long extractUserId(Jwt jwt) {
        return ((Number) jwt.getClaim("userId")).longValue();
    }
}
