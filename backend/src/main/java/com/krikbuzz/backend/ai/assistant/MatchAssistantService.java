package com.krikbuzz.backend.ai.assistant;

import com.krikbuzz.backend.ai.assistant.QuestionClassifier.Intent;
import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import com.krikbuzz.backend.scoring.service.ScoringService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class MatchAssistantService {

    private final QuestionClassifier classifier;
    private final MatchResolver matchResolver;
    private final MatchRepository matchRepository;
    private final ScoringService scoringService;
    private final LlmClientService llmClient;

    public MatchAssistantService(
            QuestionClassifier classifier,
            MatchResolver matchResolver,
            MatchRepository matchRepository,
            ScoringService scoringService,
            LlmClientService llmClient) {
        this.classifier = classifier;
        this.matchResolver = matchResolver;
        this.matchRepository = matchRepository;
        this.scoringService = scoringService;
        this.llmClient = llmClient;
    }

    public record AskRequest(
            @jakarta.validation.constraints.NotBlank(message = "Question is required")
            @jakarta.validation.constraints.Size(max = 500, message = "Question cannot exceed 500 characters")
            String question
    ) {}

    public record AskResponse(
            String question,
            String intent,
            String answer,
            boolean grounded,
            String source,
            Map<String, Object> verifiedData
    ) {}

    @Transactional(readOnly = true)
    public AskResponse ask(String matchKey, String question) {
        Intent intent = classifier.classify(question);
        CricketMatch match = matchResolver.resolve(matchKey);

        if (intent == Intent.OUT_OF_SCOPE) {
            return new AskResponse(
                    question,
                    intent.name(),
                    "I cannot answer this question from the available match data. Try asking about the current score, top scorer, wickets, run rate, last over, most sixes, best bowler, extras, target, or previous match history.",
                    true,
                    "GROUNDED_REFUSAL",
                    Map.of("matchId", match.getSlug() != null ? match.getSlug() : match.getId())
            );
        }

        MatchScorecardResponse sc = scoringService.buildScorecard(match);
        InningsScorecard current = sc.innings().isEmpty() ? null : sc.innings().get(sc.innings().size() - 1);
        if (current == null && intent != Intent.PREVIOUS_MATCHES) {
            return new AskResponse(
                    question, intent.name(),
                    "No deliveries have been recorded for this match yet.",
                    true, "GROUNDED_SQL", Map.of()
            );
        }

        Map<String, Object> facts = new LinkedHashMap<>();
        String directAnswer;

        switch (intent) {
            case TOP_SCORER -> {
                BattingEntry top = sc.innings().stream()
                        .flatMap(i -> i.batting().stream())
                        .max(Comparator.comparingInt(BattingEntry::runs))
                        .orElse(null);
                if (top == null) {
                    directAnswer = "No batting data is available yet.";
                } else {
                    facts.put("player", top.playerName());
                    facts.put("runs", top.runs());
                    facts.put("balls", top.balls());
                    facts.put("strikeRate", top.strikeRate());
                    directAnswer = top.playerName() + " is the top scorer with " + top.runs()
                            + " runs off " + top.balls() + " balls (SR " + top.strikeRate() + ").";
                }
            }
            case MOST_SIXES -> {
                BattingEntry top = sc.innings().stream()
                        .flatMap(i -> i.batting().stream())
                        .max(Comparator.comparingInt(BattingEntry::sixes).thenComparingInt(BattingEntry::runs))
                        .orElse(null);
                if (top == null || top.sixes() == 0) {
                    directAnswer = "No sixes have been hit in this match yet.";
                } else {
                    facts.put("player", top.playerName());
                    facts.put("sixes", top.sixes());
                    directAnswer = top.playerName() + " has hit the most sixes with " + top.sixes() + " six(es).";
                }
            }
            case BEST_BOWLER -> {
                BowlingEntry best = sc.innings().stream()
                        .flatMap(i -> i.bowling().stream())
                        .max(Comparator.comparingInt(BowlingEntry::wickets)
                                .thenComparing(Comparator.comparingDouble(BowlingEntry::economy).reversed()))
                        .orElse(null);
                if (best == null) {
                    directAnswer = "No bowling figures are available yet.";
                } else {
                    facts.put("bowler", best.playerName());
                    facts.put("wickets", best.wickets());
                    facts.put("runsConceded", best.runsConceded());
                    facts.put("overs", best.overs());
                    facts.put("economy", best.economy());
                    directAnswer = best.playerName() + " leads the bowling with " + best.wickets()
                            + "/" + best.runsConceded() + " in " + best.overs() + " overs (economy " + best.economy() + ").";
                }
            }
            case WICKETS -> {
                facts.put("innings", current.inningsNumber());
                facts.put("wickets", current.wickets());
                facts.put("battingTeam", current.battingTeamName());
                directAnswer = current.wickets() + " wicket(s) have fallen for " + current.battingTeamName()
                        + " in innings " + current.inningsNumber() + ".";
            }
            case RUN_RATE -> {
                facts.put("runRate", current.runRate());
                facts.put("totalRuns", current.totalRuns());
                facts.put("overs", current.overs());
                directAnswer = "The current run rate for " + current.battingTeamName() + " is "
                        + current.runRate() + " (" + current.totalRuns() + "/" + current.wickets()
                        + " in " + current.overs() + " overs).";
            }
            case LAST_OVER -> {
                if (current.overSummaries().isEmpty()) {
                    directAnswer = "No overs have been bowled yet.";
                } else {
                    OverSummary last = current.overSummaries().get(current.overSummaries().size() - 1);
                    facts.put("overNumber", last.overNumber());
                    facts.put("runs", last.runs());
                    facts.put("wickets", last.wickets());
                    facts.put("deliveries", last.deliveries());
                    directAnswer = "Over " + last.overNumber() + " produced " + last.runs()
                            + " run(s) and " + last.wickets() + " wicket(s) (" + String.join(" ", last.deliveries()) + ").";
                }
            }
            case OVERS_REMAINING -> {
                int maxOvers = ScoringService.getMaxOvers(match.getMatchType());
                if (maxOvers == 0) {
                    directAnswer = "This is a Test match with no fixed overs limit.";
                } else {
                    int remainingBalls = Math.max(0, maxOvers * 6 - current.legalBalls());
                    facts.put("ballsRemaining", remainingBalls);
                    facts.put("oversRemaining", ScoringService.formatOvers(remainingBalls));
                    directAnswer = "There are " + ScoringService.formatOvers(remainingBalls)
                            + " overs (" + remainingBalls + " legal balls) remaining in innings " + current.inningsNumber() + ".";
                }
            }
            case TARGET_REQUIRED -> {
                if (current.targetRuns() == null) {
                    directAnswer = "This is the first innings, so no target has been set yet.";
                } else {
                    facts.put("target", current.targetRuns());
                    facts.put("runsNeeded", current.runsNeeded());
                    facts.put("ballsRemaining", current.ballsRemaining());
                    facts.put("requiredRunRate", current.requiredRunRate());
                    directAnswer = current.battingTeamName() + " needs " + current.runsNeeded()
                            + " runs from " + current.ballsRemaining() + " balls to reach the target of "
                            + current.targetRuns() + " (required run rate: " + current.requiredRunRate() + ").";
                }
            }
            case EXTRAS -> {
                facts.put("totalExtras", current.extras().total());
                facts.put("wides", current.extras().wides());
                facts.put("noBalls", current.extras().noBalls());
                facts.put("byes", current.extras().byes());
                facts.put("legByes", current.extras().legByes());
                directAnswer = current.extras().total() + " extras have been conceded ("
                        + current.extras().wides() + " wides, " + current.extras().noBalls() + " no-balls, "
                        + current.extras().byes() + " byes, " + current.extras().legByes() + " leg byes).";
            }
            case RECENT_BALLS -> {
                facts.put("recentDeliveries", current.recentDeliveries());
                directAnswer = "The most recent deliveries are: " + String.join(", ", current.recentDeliveries()) + ".";
            }
            case PREVIOUS_MATCHES -> {
                List<CricketMatch> history = matchRepository.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED);
                facts.put("completedMatchesCount", history.size());
                if (history.isEmpty()) {
                    directAnswer = "There are no completed historical matches stored yet.";
                } else {
                    String list = history.stream()
                            .limit(5)
                            .map(m -> m.getTitle() + " (" + (m.getResultSummary() != null ? m.getResultSummary() : "Completed") + ")")
                            .reduce((a, b) -> a + "; " + b)
                            .orElse("");
                    directAnswer = "There are " + history.size() + " completed matches in history: " + list + ".";
                }
            }
            default -> {
                facts.put("battingTeam", current.battingTeamName());
                facts.put("score", current.totalRuns() + "/" + current.wickets());
                facts.put("overs", current.overs());
                facts.put("runRate", current.runRate());
                directAnswer = current.battingTeamName() + " is at " + current.totalRuns() + "/" + current.wickets()
                        + " in " + current.overs() + " overs (RR " + current.runRate() + ").";
            }
        }

        // Format naturally with LLM strictly constrained to verified database facts
        String source = "GROUNDED_SQL";
        String finalAnswer = directAnswer;
        if (llmClient.isConfigured()) {
            String systemPrompt = """
                    You are Krikbuzz's verified cricket statistics assistant.
                    Rephrase the verified database facts below into ONE clear, natural sentence.
                    STRICT RULE: Do NOT add, alter, estimate, or invent any number, player name, or fact not explicitly in the verified result.
                    """;
            Optional<String> llmText = llmClient.generateText(systemPrompt, "Question: " + question + "\nVerified facts: " + directAnswer);
            if (llmText.isPresent()) {
                finalAnswer = llmText.get();
                source = "GEMINI_GROUNDED";
            }
        }

        return new AskResponse(question, intent.name(), finalAnswer, true, source, facts);
    }
}
