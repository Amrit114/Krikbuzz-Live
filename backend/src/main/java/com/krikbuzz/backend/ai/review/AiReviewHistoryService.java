package com.krikbuzz.backend.ai.review;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.entity.AiReviewConversation;
import com.krikbuzz.backend.ai.entity.AiReviewMessage;
import com.krikbuzz.backend.ai.entity.MatchSummary;
import com.krikbuzz.backend.ai.entity.ViewpointPrediction;
import com.krikbuzz.backend.ai.repository.AiReviewConversationRepository;
import com.krikbuzz.backend.ai.repository.AiReviewMessageRepository;
import com.krikbuzz.backend.ai.repository.MatchSummaryRepository;
import com.krikbuzz.backend.ai.repository.ViewpointPredictionRepository;
import com.krikbuzz.backend.ai.summary.MatchSummaryService;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import com.krikbuzz.backend.scoring.service.ScoringService;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import com.krikbuzz.backend.user.service.AchievementService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AiReviewHistoryService {

    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final UserRepository userRepository;
    private final MatchResolver matchResolver;
    private final ScoringService scoringService;
    private final MatchSummaryRepository summaryRepository;
    private final MatchSummaryService summaryService;
    private final AiReviewConversationRepository convRepo;
    private final AiReviewMessageRepository msgRepo;
    private final ViewpointPredictionRepository viewpointRepo;
    private final LlmClientService llmClient;
    private final AchievementService achievementService;
    private final ObjectMapper objectMapper;

    public AiReviewHistoryService(
            MatchRepository matchRepository,
            TeamRepository teamRepository,
            UserRepository userRepository,
            MatchResolver matchResolver,
            ScoringService scoringService,
            MatchSummaryRepository summaryRepository,
            MatchSummaryService summaryService,
            AiReviewConversationRepository convRepo,
            AiReviewMessageRepository msgRepo,
            ViewpointPredictionRepository viewpointRepo,
            LlmClientService llmClient,
            AchievementService achievementService,
            ObjectMapper objectMapper) {
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.userRepository = userRepository;
        this.matchResolver = matchResolver;
        this.scoringService = scoringService;
        this.summaryRepository = summaryRepository;
        this.summaryService = summaryService;
        this.convRepo = convRepo;
        this.msgRepo = msgRepo;
        this.viewpointRepo = viewpointRepo;
        this.llmClient = llmClient;
        this.achievementService = achievementService;
        this.objectMapper = objectMapper;
    }

    // ---------- DTOs ----------

    public record HistoricalMatchCard(
            Long id,
            String slug,
            String title,
            String matchType,
            String venue,
            String team1Name,
            String team1Short,
            String team2Name,
            String team2Short,
            String winnerTeamName,
            String resultSummary,
            String innings1Score,
            String innings2Score,
            String topBatter,
            String bestBowler,
            String reviewHeadline,
            String reviewExcerpt,
            String provenance,
            Instant playedAt
    ) {}

    public record HeadToHeadResponse(
            String team1Short,
            String team2Short,
            int totalMatches,
            int team1Wins,
            int team2Wins,
            int avgFirstInningsScore,
            int highestTotal,
            List<HistoricalMatchCard> matches
    ) {}

    public record MatchReviewDetailResponse(
            HistoricalMatchCard match,
            MatchScorecardResponse scorecard,
            HeadToHeadResponse headToHead,
            List<MatchSummaryService.MatchSummaryResponse> summaries,
            Map<String, Object> overComparisonChart,
            Map<String, Object> phaseComparisonChart
    ) {}

    public record CreateConversationRequest(
            String matchKey,
            String title,
            String mode
    ) {}

    public record SendReviewMessageRequest(
            @jakarta.validation.constraints.NotBlank(message = "Message content is required")
            @jakarta.validation.constraints.Size(max = 2000, message = "Message cannot exceed 2000 characters")
            String content
    ) {}

    public record RenameConversationRequest(
            @jakarta.validation.constraints.NotBlank(message = "Title is required")
            @jakarta.validation.constraints.Size(max = 175, message = "Title cannot exceed 175 characters")
            String title
    ) {}

    public record ConversationResponse(
            Long id,
            Long matchId,
            String matchSlug,
            String matchTitle,
            String title,
            String mode,
            int messageCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ReviewMessageResponse(
            Long id,
            Long conversationId,
            String role,
            String content,
            String groundedMatchIds,
            Map<String, Object> chartPayload,
            List<Map<String, Object>> citedStats,
            Instant createdAt
    ) {}

    public record ViewpointSubmitRequest(
            String matchKey,
            Long conversationId,
            String subjectType,
            String predictedViewpoint,
            Long targetTeamId,
            String targetTeamShort,
            String targetValue,
            Integer confidencePct,
            String reasoning
    ) {}

    public record ViewpointResponse(
            Long id,
            Long userId,
            String userName,
            Long matchId,
            String matchSlug,
            String matchTitle,
            Long conversationId,
            String subjectType,
            String predictedViewpoint,
            Long targetTeamId,
            String targetValue,
            int confidencePct,
            String reasoning,
            String outcomeStatus,
            String aiHistoricalAssessment,
            Integer alignmentScore,
            String actualOutcome,
            Integer pointsAwarded,
            Instant createdAt,
            Instant resolvedAt
    ) {}

    // ---------- History Endpoints ----------

    @Transactional(readOnly = true)
    public List<HistoricalMatchCard> getHistoricalMatches() {
        List<CricketMatch> completed = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
        return completed.stream().map(this::toHistoricalCard).toList();
    }

    @Transactional(readOnly = true)
    public MatchReviewDetailResponse getMatchReviewDetail(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        HistoricalMatchCard card = toHistoricalCard(match);
        MatchScorecardResponse sc = scoringService.buildScorecard(match);
        HeadToHeadResponse h2h = getHeadToHead(match.getTeam1().getShortName(), match.getTeam2().getShortName());
        List<MatchSummaryService.MatchSummaryResponse> summaries = summaryRepository
                .findByMatchIdOrderByInningsNumberAsc(match.getId())
                .stream()
                .map(summaryService::toResponse)
                .toList();
        return new MatchReviewDetailResponse(
                card, sc, h2h, summaries,
                buildOverComparisonChart(sc),
                buildPhaseComparisonChart(sc)
        );
    }

    @Transactional(readOnly = true)
    public HeadToHeadResponse getHeadToHead(String team1Short, String team2Short) {
        List<CricketMatch> h2hMatches = matchRepository.findHeadToHead(team1Short, team2Short, MatchStatus.COMPLETED);
        int t1Wins = 0, t2Wins = 0, firstInnSum = 0, firstInnCount = 0, highest = 0;

        List<HistoricalMatchCard> cards = new ArrayList<>();
        for (CricketMatch m : h2hMatches) {
            cards.add(toHistoricalCard(m));
            if (m.getWinnerTeam() != null) {
                if (m.getWinnerTeam().getShortName().equalsIgnoreCase(team1Short)) t1Wins++;
                else if (m.getWinnerTeam().getShortName().equalsIgnoreCase(team2Short)) t2Wins++;
            }
            MatchScorecardResponse sc = scoringService.buildScorecard(m);
            if (!sc.innings().isEmpty()) {
                int s1 = sc.innings().get(0).totalRuns();
                firstInnSum += s1;
                firstInnCount++;
                for (InningsScorecard i : sc.innings()) {
                    highest = Math.max(highest, i.totalRuns());
                }
            }
        }
        int avg1 = firstInnCount == 0 ? 0 : Math.round((float) firstInnSum / firstInnCount);
        return new HeadToHeadResponse(team1Short.toUpperCase(), team2Short.toUpperCase(),
                h2hMatches.size(), t1Wins, t2Wins, avg1, highest, cards);
    }

    // ---------- Persisted AI Review Chat ----------

    @Transactional
    public ConversationResponse createConversation(Long userId, CreateConversationRequest req) {
        CricketMatch match = null;
        if (req != null && req.matchKey() != null && !req.matchKey().isBlank()) {
            match = matchResolver.resolve(req.matchKey());
        }
        String mode = normalizeMode(req != null ? req.mode() : null);
        String title = (req != null && req.title() != null && !req.title().isBlank())
                ? req.title().trim()
                : (match != null ? match.getTitle() + " Review" : "Cricket History & Review Chat");
        if (title.length() > 175) title = title.substring(0, 175);

        AiReviewConversation conv = new AiReviewConversation();
        conv.setUserId(userId);
        conv.setMatchId(match != null ? match.getId() : null);
        conv.setTitle(title);
        conv.setMode(mode);
        AiReviewConversation saved = convRepo.save(conv);

        // Seed an insightful opening AI message grounded in DB history
        List<CricketMatch> history = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
        MatchScorecardResponse focusSc = match != null ? scoringService.buildScorecard(match) : null;
        String opening = buildOpeningMessage(match, focusSc, history);
        Map<String, Object> chart = focusSc != null
                ? buildOverComparisonChart(focusSc)
                : buildHeadToHeadOverviewChart(history);
        List<Map<String, Object>> cited = buildCitedStats(match, focusSc, history);

        AiReviewMessage welcome = new AiReviewMessage();
        welcome.setConversationId(saved.getId());
        welcome.setRole("ASSISTANT");
        welcome.setContent(opening);
        welcome.setGroundedMatchIds(history.stream().limit(5).map(m -> String.valueOf(m.getId())).collect(Collectors.joining(",")));
        welcome.setChartPayloadJson(objectMapper.writeValueAsString(chart));
        welcome.setCitedStatsJson(objectMapper.writeValueAsString(cited));
        msgRepo.save(welcome);

        return toConvResponse(saved, match, 1);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> listConversations(Long userId) {
        return convRepo.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(c -> {
                    CricketMatch m = c.getMatchId() != null ? matchRepository.findById(c.getMatchId()).orElse(null) : null;
                    int count = msgRepo.findByConversationIdOrderByCreatedAtAsc(c.getId()).size();
                    return toConvResponse(c, m, count);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewMessageResponse> getMessages(Long userId, Long conversationId) {
        AiReviewConversation conv = requireOwnedConversation(userId, conversationId);
        return msgRepo.findByConversationIdOrderByCreatedAtAsc(conv.getId())
                .stream()
                .map(this::toMsgResponse)
                .toList();
    }

    @Transactional
    public ConversationResponse renameConversation(Long userId, Long conversationId, String rawTitle) {
        if (rawTitle == null || rawTitle.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Conversation title cannot be empty");
        }
        AiReviewConversation conv = requireOwnedConversation(userId, conversationId);
        String trimmed = rawTitle.trim();
        conv.setTitle(trimmed.length() > 175 ? trimmed.substring(0, 175) : trimmed);
        conv.setUpdatedAt(Instant.now());
        AiReviewConversation saved = convRepo.save(conv);
        CricketMatch match = saved.getMatchId() != null ? matchRepository.findById(saved.getMatchId()).orElse(null) : null;
        int count = msgRepo.findByConversationIdOrderByCreatedAtAsc(saved.getId()).size();
        return toConvResponse(saved, match, count);
    }

    @Transactional
    public void deleteConversation(Long userId, Long conversationId) {
        AiReviewConversation conv = requireOwnedConversation(userId, conversationId);
        convRepo.delete(conv);
    }

    @Transactional
    public List<ReviewMessageResponse> sendMessage(Long userId, Long conversationId, String rawContent) {
        if (rawContent == null || rawContent.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message content cannot be empty");
        }
        AiReviewConversation conv = requireOwnedConversation(userId, conversationId);
        String userText = rawContent.trim();

        AiReviewMessage userMsg = new AiReviewMessage();
        userMsg.setConversationId(conv.getId());
        userMsg.setRole("USER");
        userMsg.setContent(userText);
        AiReviewMessage savedUser = msgRepo.save(userMsg);

        CricketMatch focusMatch = conv.getMatchId() != null
                ? matchRepository.findById(conv.getMatchId()).orElse(null)
                : null;
        if (focusMatch == null) {
            focusMatch = matchRepository.findBySlug("demo").orElse(null);
        }

        List<CricketMatch> history = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
        MatchScorecardResponse focusSc = focusMatch != null ? scoringService.buildScorecard(focusMatch) : null;
        HeadToHeadResponse h2h = focusMatch != null
                ? getHeadToHead(focusMatch.getTeam1().getShortName(), focusMatch.getTeam2().getShortName())
                : null;

        // Build contextual grounded facts + matching interactive chart
        Map<String, Object> chartPayload = chooseBestChart(userText, focusSc, h2h, history);
        List<Map<String, Object>> citedStats = buildCitedStats(focusMatch, focusSc, history);
        String assistantText = generateGroundedReviewReply(userText, focusMatch, focusSc, h2h, history);

        String groundedIds = history.stream()
                .limit(6)
                .map(m -> String.valueOf(m.getId()))
                .collect(Collectors.joining(","));

        AiReviewMessage aiMsg = new AiReviewMessage();
        aiMsg.setConversationId(conv.getId());
        aiMsg.setRole("ASSISTANT");
        aiMsg.setContent(assistantText);
        aiMsg.setGroundedMatchIds(groundedIds);
        aiMsg.setChartPayloadJson(objectMapper.writeValueAsString(chartPayload));
        aiMsg.setCitedStatsJson(objectMapper.writeValueAsString(citedStats));
        AiReviewMessage savedAi = msgRepo.save(aiMsg);

        conv.setUpdatedAt(Instant.now());
        convRepo.save(conv);

        achievementService.unlock(
                userId,
                "CRICKET_HISTORIAN",
                "Cricket Historian",
                "Discussed match reviews and historical trends with the AI Review Assistant."
        );

        return List.of(toMsgResponse(savedUser), toMsgResponse(savedAi));
    }

    // ---------- Viewpoint Predictions ----------

    @Transactional
    public ViewpointResponse submitViewpoint(Long userId, ViewpointSubmitRequest req) {
        if (req.predictedViewpoint() == null || req.predictedViewpoint().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Predicted viewpoint is required");
        }
        String subject = normalizeSubject(req.subjectType());
        CricketMatch match = (req.matchKey() != null && !req.matchKey().isBlank())
                ? matchResolver.resolve(req.matchKey())
                : null;

        Long targetTeamId = req.targetTeamId();
        Team targetTeam = null;
        if (targetTeamId != null) {
            targetTeam = teamRepository.findById(targetTeamId).orElse(null);
        } else if (req.targetTeamShort() != null && !req.targetTeamShort().isBlank()) {
            targetTeam = teamRepository.findAll().stream()
                    .filter(t -> t.getShortName().equalsIgnoreCase(req.targetTeamShort().trim()))
                    .findFirst().orElse(null);
            if (targetTeam != null) targetTeamId = targetTeam.getId();
        }

        int confidence = req.confidencePct() != null ? Math.max(0, Math.min(100, req.confidencePct())) : 60;
        List<CricketMatch> history = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
        MatchScorecardResponse sc = match != null ? scoringService.buildScorecard(match) : null;

        AlignmentResult alignment = assessViewpointAgainstHistory(
                subject, req.predictedViewpoint(), targetTeam, req.targetValue(), confidence, match, sc, history
        );

        ViewpointPrediction vp = new ViewpointPrediction();
        vp.setUserId(userId);
        vp.setMatchId(match != null ? match.getId() : null);
        vp.setConversationId(req.conversationId());
        vp.setSubjectType(subject);
        vp.setPredictedViewpoint(req.predictedViewpoint().trim());
        vp.setTargetTeamId(targetTeamId);
        vp.setTargetValue(req.targetValue() != null ? req.targetValue().trim() : null);
        vp.setConfidencePct((short) confidence);
        vp.setReasoning(req.reasoning() != null ? req.reasoning().trim() : null);
        vp.setAiHistoricalAssessment(alignment.assessment());
        vp.setAlignmentScore((short) alignment.score());

        if (match == null || match.getStatus() == MatchStatus.COMPLETED) {
            vp.setOutcomeStatus("REVIEWED");
            vp.setResolvedAt(Instant.now());
            vp.setPointsAwarded(alignment.score() >= 65 ? 5 : 2);
        } else {
            vp.setOutcomeStatus("PENDING");
        }

        ViewpointPrediction saved = viewpointRepo.save(vp);
        achievementService.unlock(
                userId,
                "VIEWPOINT_CALL",
                "Pundit's Viewpoint",
                "Recorded your first match viewpoint backed by historical cricket analysis."
        );

        User user = userRepository.findById(userId).orElse(null);
        return toViewpointResponse(saved, user, match);
    }

    @Transactional(readOnly = true)
    public List<ViewpointResponse> getUserViewpoints(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        return viewpointRepo.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(v -> {
                    CricketMatch m = v.getMatchId() != null ? matchRepository.findById(v.getMatchId()).orElse(null) : null;
                    return toViewpointResponse(v, user, m);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMatchViewpointConsensus(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        List<ViewpointPrediction> list = viewpointRepo.findByMatchIdOrderByCreatedAtDesc(match.getId());
        Map<Long, String> userNames = new HashMap<>();
        if (!list.isEmpty()) {
            Set<Long> ids = list.stream().map(ViewpointPrediction::getUserId).collect(Collectors.toSet());
            for (User u : userRepository.findAllById(ids)) userNames.put(u.getId(), u.getDisplayName());
        }
        Map<String, Long> teamVotes = new LinkedHashMap<>();
        teamVotes.put(match.getTeam1().getShortName(), 0L);
        teamVotes.put(match.getTeam2().getShortName(), 0L);

        int avgConf = 0;
        for (ViewpointPrediction v : list) {
            avgConf += v.getConfidencePct();
            if (v.getTargetTeamId() != null) {
                if (v.getTargetTeamId().equals(match.getTeam1().getId())) {
                    teamVotes.merge(match.getTeam1().getShortName(), 1L, Long::sum);
                } else if (v.getTargetTeamId().equals(match.getTeam2().getId())) {
                    teamVotes.merge(match.getTeam2().getShortName(), 1L, Long::sum);
                }
            }
        }
        avgConf = list.isEmpty() ? 0 : Math.round((float) avgConf / list.size());

        List<ViewpointResponse> recent = list.stream().limit(20)
                .map(v -> new ViewpointResponse(
                        v.getId(), v.getUserId(), userNames.getOrDefault(v.getUserId(), "Fan"),
                        match.getId(), match.getSlug(), match.getTitle(), v.getConversationId(),
                        v.getSubjectType(), v.getPredictedViewpoint(), v.getTargetTeamId(),
                        v.getTargetValue(), v.getConfidencePct(), v.getReasoning(),
                        v.getOutcomeStatus(), v.getAiHistoricalAssessment(),
                        v.getAlignmentScore() != null ? v.getAlignmentScore().intValue() : null,
                        v.getActualOutcome(), v.getPointsAwarded(), v.getCreatedAt(), v.getResolvedAt()
                ))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("matchId", match.getSlug() != null ? match.getSlug() : match.getId());
        result.put("totalViewpoints", list.size());
        result.put("averageConfidence", avgConf);
        result.put("winnerConsensus", teamVotes);
        result.put("viewpoints", recent);
        return result;
    }

    /**
     * Resolves pending viewpoint predictions once a match completes.
     */
    @Transactional
    public void resolveViewpointsForMatch(CricketMatch match) {
        if (match.getStatus() != MatchStatus.COMPLETED) return;
        List<ViewpointPrediction> pending = viewpointRepo.findByMatchIdAndOutcomeStatus(match.getId(), "PENDING");
        if (pending.isEmpty()) return;

        MatchScorecardResponse sc = scoringService.buildScorecard(match);
        int firstInningsRuns = sc.innings().isEmpty() ? 0 : sc.innings().get(0).totalRuns();
        BattingEntry topBatter = sc.innings().stream()
                .flatMap(i -> i.batting().stream())
                .max(Comparator.comparingInt(BattingEntry::runs))
                .orElse(null);

        Instant now = Instant.now();
        for (ViewpointPrediction vp : pending) {
            boolean correct = false;
            String actual = match.getResultSummary() != null ? match.getResultSummary() : "Match Completed";
            if ("MATCH_WINNER".equals(vp.getSubjectType()) && match.getWinnerTeam() != null) {
                actual = match.getWinnerTeam().getName() + " won";
                correct = (vp.getTargetTeamId() != null && vp.getTargetTeamId().equals(match.getWinnerTeam().getId()))
                        || vp.getPredictedViewpoint().toLowerCase().contains(match.getWinnerTeam().getName().toLowerCase())
                        || vp.getPredictedViewpoint().toLowerCase().contains(match.getWinnerTeam().getShortName().toLowerCase());
                vp.setOutcomeStatus(correct ? "CORRECT" : "INCORRECT");
                vp.setPointsAwarded(correct ? 15 : 0);
            } else if ("TOTAL_SCORE_BAND".equals(vp.getSubjectType()) && vp.getTargetValue() != null) {
                actual = "1st Innings: " + firstInningsRuns;
                correct = matchesScoreRange(vp.getTargetValue(), firstInningsRuns);
                vp.setOutcomeStatus(correct ? "CORRECT" : "INCORRECT");
                vp.setPointsAwarded(correct ? 12 : 0);
            } else if ("TOP_SCORER".equals(vp.getSubjectType()) && topBatter != null) {
                actual = "Top scorer: " + topBatter.playerName() + " (" + topBatter.runs() + ")";
                String needle = vp.getTargetValue() != null && !vp.getTargetValue().isBlank()
                        ? vp.getTargetValue() : vp.getPredictedViewpoint();
                correct = needle.toLowerCase().contains(topBatter.playerName().toLowerCase());
                vp.setOutcomeStatus(correct ? "CORRECT" : "INCORRECT");
                vp.setPointsAwarded(correct ? 15 : 0);
            } else {
                vp.setOutcomeStatus("REVIEWED");
                vp.setPointsAwarded(5);
            }
            vp.setActualOutcome(actual);
            vp.setResolvedAt(now);
            viewpointRepo.save(vp);
        }
    }

    // ---------- Internal Analytics & Chart Builders ----------

    private HistoricalMatchCard toHistoricalCard(CricketMatch m) {
        MatchScorecardResponse sc = scoringService.buildScorecard(m);
        String i1 = sc.innings().size() >= 1
                ? sc.innings().get(0).battingTeamShort() + " " + sc.innings().get(0).totalRuns() + "/" + sc.innings().get(0).wickets() + " (" + sc.innings().get(0).overs() + ")"
                : "N/A";
        String i2 = sc.innings().size() >= 2
                ? sc.innings().get(1).battingTeamShort() + " " + sc.innings().get(1).totalRuns() + "/" + sc.innings().get(1).wickets() + " (" + sc.innings().get(1).overs() + ")"
                : "N/A";

        BattingEntry top = sc.innings().stream().flatMap(i -> i.batting().stream())
                .max(Comparator.comparingInt(BattingEntry::runs)).orElse(null);
        BowlingEntry best = sc.innings().stream().flatMap(i -> i.bowling().stream())
                .max(Comparator.comparingInt(BowlingEntry::wickets)
                        .thenComparing(Comparator.comparingDouble(BowlingEntry::economy).reversed()))
                .orElse(null);

        MatchSummary review = summaryRepository.findByMatchIdAndInningsNumberAndSummaryType(m.getId(), (short) 0, "MATCH_REVIEW").orElse(null);
        String headline = review != null ? review.getHeadline() : (m.getResultSummary() != null ? m.getResultSummary() : m.getTitle());
        String excerpt = review != null ? review.getSummaryText() : "Full scorecard and phase breakdown ready for AI review.";

        return new HistoricalMatchCard(
                m.getId(), m.getSlug(), m.getTitle(), m.getMatchType().name(), m.getVenue(),
                m.getTeam1().getName(), m.getTeam1().getShortName(),
                m.getTeam2().getName(), m.getTeam2().getShortName(),
                m.getWinnerTeam() != null ? m.getWinnerTeam().getName() : null,
                m.getResultSummary(), i1, i2,
                top != null ? top.playerName() + " (" + top.runs() + ")" : "N/A",
                best != null ? best.playerName() + " (" + best.wickets() + "/" + best.runsConceded() + ")" : "N/A",
                headline, excerpt, m.getProvenance(),
                m.getScheduledAt() != null ? m.getScheduledAt() : m.getCreatedAt()
        );
    }

    private Map<String, Object> chooseBestChart(
            String query,
            MatchScorecardResponse focusSc,
            HeadToHeadResponse h2h,
            List<CricketMatch> history) {
        String q = query.toLowerCase(Locale.ROOT);
        if ((q.contains("head") || q.contains("compare") || q.contains("history") || q.contains("previous") || q.contains("win"))
                && h2h != null && h2h.totalMatches() > 0) {
            return buildHeadToHeadChart(h2h);
        }
        if ((q.contains("phase") || q.contains("powerplay") || q.contains("death") || q.contains("middle")) && focusSc != null) {
            return buildPhaseComparisonChart(focusSc);
        }
        if ((q.contains("batter") || q.contains("top") || q.contains("scorer") || q.contains("bowler") || q.contains("player")) && focusSc != null) {
            return buildBattingImpactChart(focusSc);
        }
        if (focusSc != null && !focusSc.innings().isEmpty()) {
            return buildOverComparisonChart(focusSc);
        }
        return buildHeadToHeadOverviewChart(history);
    }

    private Map<String, Object> buildOverComparisonChart(MatchScorecardResponse sc) {
        Map<Integer, Map<String, Object>> byOver = new TreeMap<>();
        for (InningsScorecard inn : sc.innings()) {
            String key = inn.battingTeamShort() + " (Inn " + inn.inningsNumber() + ")";
            for (OverSummary o : inn.overSummaries()) {
                Map<String, Object> point = byOver.computeIfAbsent(o.overNumber(), k -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("label", "Ov " + k);
                    return m;
                });
                point.put(key, o.runs());
            }
        }
        List<String> series = sc.innings().stream()
                .map(i -> i.battingTeamShort() + " (Inn " + i.inningsNumber() + ")")
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chartType", "over_comparison");
        payload.put("title", sc.title() + " — Runs per Over");
        payload.put("series", series);
        payload.put("data", new ArrayList<>(byOver.values()));
        return payload;
    }

    private Map<String, Object> buildPhaseComparisonChart(MatchScorecardResponse sc) {
        Map<String, Map<String, Object>> byPhase = new LinkedHashMap<>();
        for (InningsScorecard inn : sc.innings()) {
            String key = inn.battingTeamShort() + " RR";
            for (PhaseBreakdown p : inn.phaseBreakdown()) {
                Map<String, Object> row = byPhase.computeIfAbsent(p.phase(), k -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("label", p.phase() + " (" + p.overRange() + ")");
                    return m;
                });
                row.put(key, p.runRate());
            }
        }
        List<String> series = sc.innings().stream().map(i -> i.battingTeamShort() + " RR").toList();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chartType", "phase_comparison");
        payload.put("title", sc.title() + " — Run Rate by Phase");
        payload.put("series", series);
        payload.put("data", new ArrayList<>(byPhase.values()));
        return payload;
    }

    private Map<String, Object> buildBattingImpactChart(MatchScorecardResponse sc) {
        List<Map<String, Object>> rows = sc.innings().stream()
                .flatMap(i -> i.batting().stream().map(b -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("label", b.playerName().split(" ")[0]);
                    row.put("Runs", b.runs());
                    row.put("SR", b.strikeRate());
                    return row;
                }))
                .sorted((a, b) -> Integer.compare((Integer) b.get("Runs"), (Integer) a.get("Runs")))
                .limit(6)
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chartType", "batting_impact");
        payload.put("title", sc.title() + " — Top Batting Impact");
        payload.put("series", List.of("Runs"));
        payload.put("data", rows);
        return payload;
    }

    private Map<String, Object> buildHeadToHeadChart(HeadToHeadResponse h2h) {
        Map<String, Object> r1 = new LinkedHashMap<>();
        r1.put("label", h2h.team1Short());
        r1.put("Wins", h2h.team1Wins());
        Map<String, Object> r2 = new LinkedHashMap<>();
        r2.put("label", h2h.team2Short());
        r2.put("Wins", h2h.team2Wins());

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chartType", "head_to_head");
        payload.put("title", h2h.team1Short() + " vs " + h2h.team2Short() + " — Stored Match Wins");
        payload.put("series", List.of("Wins"));
        payload.put("data", List.of(r1, r2));
        return payload;
    }

    private Map<String, Object> buildHeadToHeadOverviewChart(List<CricketMatch> history) {
        Map<String, Integer> wins = new LinkedHashMap<>();
        for (CricketMatch m : history) {
            if (m.getWinnerTeam() != null) {
                wins.merge(m.getWinnerTeam().getShortName(), 1, Integer::sum);
            }
        }
        List<Map<String, Object>> data = wins.entrySet().stream()
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("label", e.getKey());
                    row.put("Wins", e.getValue());
                    return row;
                })
                .toList();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("chartType", "head_to_head");
        payload.put("title", "Stored Match History — Wins by Team");
        payload.put("series", List.of("Wins"));
        payload.put("data", data);
        return payload;
    }

    private List<Map<String, Object>> buildCitedStats(
            CricketMatch focus, MatchScorecardResponse sc, List<CricketMatch> history) {
        List<Map<String, Object>> cited = new ArrayList<>();
        if (sc != null && !sc.innings().isEmpty()) {
            InningsScorecard latest = sc.innings().get(sc.innings().size() - 1);
            cited.add(Map.of(
                    "label", focus.getTitle(),
                    "value", latest.battingTeamShort() + " " + latest.totalRuns() + "/" + latest.wickets() + " (" + latest.overs() + ")"
            ));
            cited.add(Map.of("label", "Current/Final RR", "value", String.valueOf(latest.runRate())));
        }
        cited.add(Map.of("label", "Stored Completed Matches", "value", String.valueOf(history.size())));
        return cited;
    }

    private String buildOpeningMessage(CricketMatch focus, MatchScorecardResponse sc, List<CricketMatch> history) {
        StringBuilder sb = new StringBuilder();
        if (focus != null && sc != null) {
            sb.append("Welcome to the AI Cricket Review Studio for **").append(focus.getTitle()).append("**. ");
            if (!sc.innings().isEmpty()) {
                InningsScorecard first = sc.innings().get(0);
                sb.append(first.battingTeamName()).append(" recorded ").append(first.totalRuns())
                        .append("/").append(first.wickets()).append(" in ").append(first.overs()).append(" overs");
                if (sc.innings().size() > 1) {
                    InningsScorecard second = sc.innings().get(1);
                    sb.append(", followed by ").append(second.battingTeamName()).append(" at ")
                            .append(second.totalRuns()).append("/").append(second.wickets())
                            .append(" (").append(second.overs()).append(")");
                }
                sb.append(". ");
            }
        } else {
            sb.append("Welcome to the AI Cricket Review & Match History Studio. ");
        }
        sb.append("I have ").append(history.size()).append(" completed historical match(es) loaded from PostgreSQL. ")
                .append("Ask me to review phase run rates, compare previous meetings, highlight turning points, or submit your own **viewpoint prediction** on the right panel to test it against match history!");
        return sb.toString();
    }

    private String generateGroundedReviewReply(
            String query,
            CricketMatch focus,
            MatchScorecardResponse sc,
            HeadToHeadResponse h2h,
            List<CricketMatch> history) {

        StringBuilder context = new StringBuilder();
        if (focus != null && sc != null) {
            context.append("Focus Match: ").append(focus.getTitle())
                    .append(" [").append(focus.getStatus()).append("] at ").append(focus.getVenue()).append(". ");
            for (InningsScorecard inn : sc.innings()) {
                context.append("Innings ").append(inn.inningsNumber()).append(": ")
                        .append(inn.battingTeamName()).append(" ").append(inn.totalRuns()).append("/")
                        .append(inn.wickets()).append(" in ").append(inn.overs())
                        .append(" overs (RR ").append(inn.runRate()).append("). ");
                for (PhaseBreakdown p : inn.phaseBreakdown()) {
                    context.append(p.phase()).append(" ").append(p.runs()).append("/").append(p.wickets())
                            .append(" (RR ").append(p.runRate()).append("). ");
                }
                inn.batting().stream().max(Comparator.comparingInt(BattingEntry::runs))
                        .ifPresent(b -> context.append("Top batter: ").append(b.playerName())
                                .append(" ").append(b.runs()).append("(").append(b.balls()).append("). "));
                inn.bowling().stream().max(Comparator.comparingInt(BowlingEntry::wickets))
                        .ifPresent(bw -> context.append("Top bowler: ").append(bw.playerName())
                                .append(" ").append(bw.wickets()).append("/").append(bw.runsConceded()).append(". "));
            }
            if (focus.getResultSummary() != null) {
                context.append("Result: ").append(focus.getResultSummary()).append(". ");
            }
        }
        if (h2h != null && h2h.totalMatches() > 0) {
            context.append("Head-to-Head (stored): ").append(h2h.team1Short()).append(" ").append(h2h.team1Wins())
                    .append(" - ").append(h2h.team2Wins()).append(" ").append(h2h.team2Short())
                    .append(", Avg 1st innings: ").append(h2h.avgFirstInningsScore())
                    .append(", Highest total: ").append(h2h.highestTotal()).append(". ");
        }
        context.append("Previous Completed Matches: ");
        for (CricketMatch m : history.stream().limit(5).toList()) {
            context.append(m.getTitle()).append(" => ").append(m.getResultSummary()).append("; ");
        }

        if (llmClient.isConfigured()) {
            String sys = """
                    You are Krikbuzz's senior cricket analyst in a persistent match-review chat.
                    Answer the user's question in 3-4 insightful sentences grounded STRICTLY in the database facts provided.
                    Do NOT invent player names, scores, venues, or win percentages not present in the facts.
                    End with one short takeaway that helps the fan form a viewpoint prediction.
                    """;
            Optional<String> ai = llmClient.generateText(sys, "Verified DB Context:\n" + context + "\n\nUser question: " + query);
            if (ai.isPresent()) {
                return ai.get();
            }
        }

        // Crisp deterministic grounded analyst response
        StringBuilder reply = new StringBuilder();
        String q = query.toLowerCase(Locale.ROOT);

        if (sc != null && !sc.innings().isEmpty()) {
            InningsScorecard latest = sc.innings().get(sc.innings().size() - 1);
            if (q.contains("phase") || q.contains("powerplay") || q.contains("death") || q.contains("collapse")) {
                reply.append("Phase breakdown for ").append(focus.getTitle()).append(": ");
                List<String> bits = new ArrayList<>();
                for (InningsScorecard inn : sc.innings()) {
                    String ps = inn.phaseBreakdown().stream()
                            .map(p -> p.phase() + " " + p.runs() + "/" + p.wickets() + " (RR " + p.runRate() + ")")
                            .collect(Collectors.joining(", "));
                    bits.add(inn.battingTeamShort() + " — " + (ps.isEmpty() ? "in progress" : ps));
                }
                reply.append(String.join(" | ", bits)).append(". ");
            } else if (q.contains("top") || q.contains("batter") || q.contains("bowler") || q.contains("player")) {
                BattingEntry top = sc.innings().stream().flatMap(i -> i.batting().stream())
                        .max(Comparator.comparingInt(BattingEntry::runs)).orElse(null);
                BowlingEntry best = sc.innings().stream().flatMap(i -> i.bowling().stream())
                        .max(Comparator.comparingInt(BowlingEntry::wickets)
                                .thenComparing(Comparator.comparingDouble(BowlingEntry::economy).reversed()))
                        .orElse(null);
                if (top != null) {
                    reply.append("Standout batter in ").append(focus.getTitle()).append(" is ")
                            .append(top.playerName()).append(" with ").append(top.runs()).append(" off ")
                            .append(top.balls()).append(" balls (SR ").append(top.strikeRate()).append("). ");
                }
                if (best != null) {
                    reply.append("With the ball, ").append(best.playerName()).append(" leads with ")
                            .append(best.wickets()).append("/").append(best.runsConceded())
                            .append(" at economy ").append(best.economy()).append(". ");
                }
            } else {
                reply.append("In ").append(focus.getTitle()).append(", ").append(latest.battingTeamName())
                        .append(" stands at ").append(latest.totalRuns()).append("/").append(latest.wickets())
                        .append(" in ").append(latest.overs()).append(" overs (RR ").append(latest.runRate()).append("). ");
                if (focus.getResultSummary() != null) {
                    reply.append("Final outcome: ").append(focus.getResultSummary()).append(". ");
                }
            }
        }

        if (h2h != null && h2h.totalMatches() > 0) {
            reply.append("Across ").append(h2h.totalMatches()).append(" stored completed meeting(s), ")
                    .append(h2h.team1Short()).append(" leads/trails ").append(h2h.team1Wins()).append("-")
                    .append(h2h.team2Wins()).append(" against ").append(h2h.team2Short())
                    .append(" (avg 1st innings ").append(h2h.avgFirstInningsScore())
                    .append(", highest total ").append(h2h.highestTotal()).append("). ");
        } else {
            reply.append("Across ").append(history.size()).append(" completed matches in our archive, you can review patterns using the attached chart. ");
        }

        reply.append("Tip: Log your own viewpoint prediction in the panel on the right to compare your confidence with these historical trends!");
        return reply.toString();
    }

    private AlignmentResult assessViewpointAgainstHistory(
            String subject,
            String viewpointText,
            Team targetTeam,
            String targetValue,
            int confidence,
            CricketMatch match,
            MatchScorecardResponse sc,
            List<CricketMatch> history) {

        if ("MATCH_WINNER".equals(subject) && match != null && targetTeam != null) {
            HeadToHeadResponse h2h = getHeadToHead(match.getTeam1().getShortName(), match.getTeam2().getShortName());
            int teamWins = targetTeam.getShortName().equalsIgnoreCase(h2h.team1Short()) ? h2h.team1Wins() : h2h.team2Wins();
            double histRate = h2h.totalMatches() == 0 ? 50.0 : (teamWins * 100.0) / h2h.totalMatches();
            double liveProb = sc != null
                    ? (targetTeam.getId().equals(match.getTeam1().getId()) ? sc.estimatedWinProbTeam1() : sc.estimatedWinProbTeam2())
                    : 50.0;
            int score = (int) Math.round(0.45 * histRate + 0.55 * liveProb);
            String msg = "In " + h2h.totalMatches() + " stored " + h2h.team1Short() + " vs " + h2h.team2Short()
                    + " matches, " + targetTeam.getName() + " won " + teamWins + " (" + Math.round(histRate) + "%). "
                    + "Combined with current match momentum (est. " + Math.round(liveProb) + "%), your "
                    + confidence + "% confidence viewpoint has a " + score + "/100 historical alignment.";
            return new AlignmentResult(score, msg);
        }

        if ("TOTAL_SCORE_BAND".equals(subject)) {
            int avg1 = computeAvgFirstInnings(history);
            String band = targetValue != null ? targetValue : viewpointText;
            boolean highCall = band.contains("180") || band.contains("200") || band.toLowerCase().contains("high");
            int score = avg1 == 0 ? 60 : (highCall ? (avg1 >= 175 ? 78 : 52) : (avg1 < 175 ? 76 : 54));
            String msg = "Stored completed matches average " + avg1 + " in the first innings. "
                    + "Your score band call ('" + band + "') aligns at " + score + "/100 with our historical baseline.";
            return new AlignmentResult(score, msg);
        }

        // General insight / top scorer check grounded in live/archive stats
        int base = 62;
        if (sc != null && !sc.innings().isEmpty()) {
            String vpLower = viewpointText.toLowerCase(Locale.ROOT);
            boolean namesActivePlayer = sc.innings().stream()
                    .flatMap(i -> i.batting().stream())
                    .anyMatch(b -> vpLower.contains(b.playerName().toLowerCase(Locale.ROOT).split(" ")[0]));
            if (namesActivePlayer) base += 16;
        }
        String msg = "Evaluated against " + history.size() + " completed historical match(es)"
                + (match != null ? " and " + match.getTitle() : "")
                + ". Your viewpoint earned a " + Math.min(95, base) + "/100 historical grounding score and is saved to your profile.";
        return new AlignmentResult(Math.min(95, base), msg);
    }

    private int computeAvgFirstInnings(List<CricketMatch> history) {
        int sum = 0, count = 0;
        for (CricketMatch m : history) {
            MatchScorecardResponse sc = scoringService.buildScorecard(m);
            if (!sc.innings().isEmpty()) {
                sum += sc.innings().get(0).totalRuns();
                count++;
            }
        }
        return count == 0 ? 0 : Math.round((float) sum / count);
    }

    private boolean matchesScoreRange(String range, int actualRuns) {
        String r = range.replace("–", "-").replace(" ", "");
        if (r.endsWith("+")) {
            try {
                return actualRuns >= Integer.parseInt(r.substring(0, r.length() - 1));
            } catch (NumberFormatException ignored) {
                return false;
            }
        }
        if (r.contains("-")) {
            String[] parts = r.split("-");
            try {
                return actualRuns >= Integer.parseInt(parts[0]) && actualRuns <= Integer.parseInt(parts[1]);
            } catch (Exception ignored) {
                return false;
            }
        }
        return false;
    }

    private AiReviewConversation requireOwnedConversation(Long userId, Long conversationId) {
        AiReviewConversation conv = convRepo.findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        if (!conv.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this conversation");
        }
        return conv;
    }

    private String normalizeMode(String raw) {
        if (raw == null || raw.isBlank()) return "MATCH_REVIEW";
        String m = raw.trim().toUpperCase(Locale.ROOT);
        return switch (m) {
            case "MATCH_REVIEW", "HISTORY_COMPARE", "LIVE_ANALYSIS" -> m;
            default -> "MATCH_REVIEW";
        };
    }

    private String normalizeSubject(String raw) {
        if (raw == null || raw.isBlank()) return "KEY_INSIGHT";
        String s = raw.trim().toUpperCase(Locale.ROOT);
        return switch (s) {
            case "MATCH_WINNER", "TOTAL_SCORE_BAND", "TOP_SCORER", "KEY_INSIGHT" -> s;
            default -> "KEY_INSIGHT";
        };
    }

    private ConversationResponse toConvResponse(AiReviewConversation c, CricketMatch m, int count) {
        return new ConversationResponse(
                c.getId(), c.getMatchId(),
                m != null ? m.getSlug() : null,
                m != null ? m.getTitle() : "All Matches History",
                c.getTitle(), c.getMode(), count, c.getCreatedAt(), c.getUpdatedAt()
        );
    }

    @SuppressWarnings("unchecked")
    private ReviewMessageResponse toMsgResponse(AiReviewMessage m) {
        Map<String, Object> chart = null;
        List<Map<String, Object>> cited = List.of();
        if (m.getChartPayloadJson() != null && !m.getChartPayloadJson().isBlank()) {
            try { chart = objectMapper.readValue(m.getChartPayloadJson(), Map.class); } catch (Exception ignored) {}
        }
        if (m.getCitedStatsJson() != null && !m.getCitedStatsJson().isBlank()) {
            try { cited = objectMapper.readValue(m.getCitedStatsJson(), List.class); } catch (Exception ignored) {}
        }
        return new ReviewMessageResponse(
                m.getId(), m.getConversationId(), m.getRole(), m.getContent(),
                m.getGroundedMatchIds(), chart, cited, m.getCreatedAt()
        );
    }

    private ViewpointResponse toViewpointResponse(ViewpointPrediction v, User user, CricketMatch m) {
        return new ViewpointResponse(
                v.getId(), v.getUserId(),
                user != null ? user.getDisplayName() : "Fan",
                v.getMatchId(),
                m != null ? m.getSlug() : null,
                m != null ? m.getTitle() : "Historical Archive",
                v.getConversationId(), v.getSubjectType(), v.getPredictedViewpoint(),
                v.getTargetTeamId(), v.getTargetValue(), v.getConfidencePct(),
                v.getReasoning(), v.getOutcomeStatus(), v.getAiHistoricalAssessment(),
                v.getAlignmentScore() != null ? v.getAlignmentScore().intValue() : null,
                v.getActualOutcome(), v.getPointsAwarded(), v.getCreatedAt(), v.getResolvedAt()
        );
    }

    private record AlignmentResult(int score, String assessment) {}
}
