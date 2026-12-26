package com.krikbuzz.backend.ai.summary;

import com.krikbuzz.backend.ai.client.LlmClientService;
import com.krikbuzz.backend.ai.entity.MatchSummary;
import com.krikbuzz.backend.ai.repository.MatchSummaryRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import com.krikbuzz.backend.scoring.service.ScoringService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.*;

@Service
public class MatchSummaryService {

    private final MatchSummaryRepository summaryRepository;
    private final ScoringService scoringService;
    private final MatchResolver matchResolver;
    private final LlmClientService llmClient;
    private final ObjectMapper objectMapper;

    public MatchSummaryService(
            MatchSummaryRepository summaryRepository,
            ScoringService scoringService,
            MatchResolver matchResolver,
            LlmClientService llmClient,
            ObjectMapper objectMapper) {
        this.summaryRepository = summaryRepository;
        this.scoringService = scoringService;
        this.matchResolver = matchResolver;
        this.llmClient = llmClient;
        this.objectMapper = objectMapper;
    }

    public record MatchSummaryResponse(
            Long id,
            Long matchId,
            int inningsNumber,
            String summaryType,
            String headline,
            String summaryText,
            List<String> highlights,
            Map<String, Object> stats,
            String source,
            Instant createdAt
    ) {}

    @Transactional
    public MatchSummaryResponse generateInningsSummary(CricketMatch match, int inningsNumber) {
        Optional<MatchSummary> existing = summaryRepository.findByMatchIdAndInningsNumberAndSummaryType(
                match.getId(), (short) inningsNumber, "INNINGS_SUMMARY"
        );
        if (existing.isPresent()) return toResponse(existing.get());

        MatchScorecardResponse sc = scoringService.buildScorecard(match);
        InningsScorecard inn = sc.innings().stream()
                .filter(i -> i.inningsNumber() == inningsNumber)
                .findFirst()
                .orElse(null);
        if (inn == null) return null;

        BattingEntry topBatter = inn.batting().stream()
                .max(Comparator.comparingInt(BattingEntry::runs))
                .orElse(null);
        BowlingEntry bestBowler = inn.bowling().stream()
                .max(Comparator.comparingInt(BowlingEntry::wickets)
                        .thenComparing(Comparator.comparingDouble(BowlingEntry::economy).reversed()))
                .orElse(null);
        OverSummary bestOver = inn.overSummaries().stream()
                .max(Comparator.comparingInt(OverSummary::runs))
                .orElse(null);

        List<String> highlights = new ArrayList<>();
        if (topBatter != null) {
            highlights.add("Top scorer: " + topBatter.playerName() + " with " + topBatter.runs()
                    + " runs (" + topBatter.balls() + " balls, " + topBatter.fours() + " fours, " + topBatter.sixes() + " sixes).");
        }
        if (bestBowler != null) {
            highlights.add("Standout bowler: " + bestBowler.playerName() + " took " + bestBowler.wickets()
                    + "/" + bestBowler.runsConceded() + " in " + bestBowler.overs() + " overs.");
        }
        if (bestOver != null) {
            highlights.add("Highest-scoring over: Over " + bestOver.overNumber() + " yielded "
                    + bestOver.runs() + " runs" + (bestOver.wickets() > 0 ? " and " + bestOver.wickets() + " wicket(s)." : "."));
        }

        String headline = inn.battingTeamName() + " posted " + inn.totalRuns() + "/" + inn.wickets()
                + " in " + inn.overs() + " overs";

        String groundedSummary = inn.battingTeamName() + " finished Innings " + inningsNumber + " on "
                + inn.totalRuns() + "/" + inn.wickets() + " (" + inn.overs() + " overs, RR " + inn.runRate()
                + ", extras " + inn.extras().total() + "). " + String.join(" ", highlights);

        String source = "GROUNDED_ENGINE";
        if (llmClient.isConfigured()) {
            String sys = "Summarize the cricket innings in 2 crisp sentences using ONLY the verified facts provided. Do not add new numbers.";
            Optional<String> ai = llmClient.generateText(sys, groundedSummary);
            if (ai.isPresent()) {
                groundedSummary = ai.get();
                source = "GEMINI";
            }
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("battingTeam", inn.battingTeamName());
        stats.put("totalRuns", inn.totalRuns());
        stats.put("wickets", inn.wickets());
        stats.put("overs", inn.overs());
        stats.put("runRate", inn.runRate());
        stats.put("extras", inn.extras().total());
        stats.put("topBatter", topBatter != null ? topBatter.playerName() + " (" + topBatter.runs() + ")" : "N/A");
        stats.put("bestBowler", bestBowler != null ? bestBowler.playerName() + " (" + bestBowler.wickets() + "/" + bestBowler.runsConceded() + ")" : "N/A");
        stats.put("highestOver", bestOver != null ? "Over " + bestOver.overNumber() + " (" + bestOver.runs() + " runs)" : "N/A");

        MatchSummary ms = new MatchSummary();
        ms.setMatchId(match.getId());
        ms.setInningsNumber((short) inningsNumber);
        ms.setSummaryType("INNINGS_SUMMARY");
        ms.setHeadline(headline);
        ms.setSummaryText(groundedSummary);
        ms.setHighlightsJson(objectMapper.writeValueAsString(highlights));
        ms.setStatsJson(objectMapper.writeValueAsString(stats));
        ms.setSource(source);
        return toResponse(summaryRepository.save(ms));
    }

    @Transactional
    public MatchSummaryResponse generateMatchReview(CricketMatch match) {
        Optional<MatchSummary> existing = summaryRepository.findByMatchIdAndInningsNumberAndSummaryType(
                match.getId(), (short) 0, "MATCH_REVIEW"
        );
        if (existing.isPresent()) return toResponse(existing.get());

        MatchScorecardResponse sc = scoringService.buildScorecard(match);
        if (sc.innings().isEmpty()) return null;

        BattingEntry playerOfBatting = sc.innings().stream()
                .flatMap(i -> i.batting().stream())
                .max(Comparator.comparingInt(BattingEntry::runs))
                .orElse(null);

        BowlingEntry playerOfBowling = sc.innings().stream()
                .flatMap(i -> i.bowling().stream())
                .max(Comparator.comparingInt(BowlingEntry::wickets)
                        .thenComparing(Comparator.comparingDouble(BowlingEntry::economy).reversed()))
                .orElse(null);

        StringBuilder scorelines = new StringBuilder();
        for (InningsScorecard i : sc.innings()) {
            if (scorelines.length() > 0) scorelines.append(" vs ");
            scorelines.append(i.battingTeamShort()).append(" ").append(i.totalRuns()).append("/").append(i.wickets())
                    .append(" (").append(i.overs()).append(")");
        }

        List<String> highlights = new ArrayList<>();
        highlights.add("Match scoreline: " + scorelines + ".");
        if (playerOfBatting != null) {
            highlights.add("Best batting effort: " + playerOfBatting.playerName() + " scored "
                    + playerOfBatting.runs() + " off " + playerOfBatting.balls() + " balls (SR " + playerOfBatting.strikeRate() + ").");
        }
        if (playerOfBowling != null) {
            highlights.add("Best bowling spell: " + playerOfBowling.playerName() + " claimed "
                    + playerOfBowling.wickets() + "/" + playerOfBowling.runsConceded() + " in " + playerOfBowling.overs() + " overs.");
        }

        String headline = match.getResultSummary() != null && !match.getResultSummary().isBlank()
                ? match.getResultSummary()
                : match.getTitle() + " Review";

        String reviewText = headline + ". " + String.join(" ", highlights);
        String source = "GROUNDED_ENGINE";
        if (llmClient.isConfigured()) {
            String sys = "Write a concise 3-sentence post-match cricket review using ONLY the provided facts. Never invent statistics.";
            Optional<String> ai = llmClient.generateText(sys, reviewText);
            if (ai.isPresent()) {
                reviewText = ai.get();
                source = "GEMINI";
            }
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("scoreline", scorelines.toString());
        stats.put("winner", match.getWinnerTeam() != null ? match.getWinnerTeam().getName() : "TBD");
        stats.put("venue", match.getVenue());
        stats.put("matchType", match.getMatchType().name());
        stats.put("topBatter", playerOfBatting != null ? playerOfBatting.playerName() + " (" + playerOfBatting.runs() + ")" : "N/A");
        stats.put("bestBowler", playerOfBowling != null ? playerOfBowling.playerName() + " (" + playerOfBowling.wickets() + "/" + playerOfBowling.runsConceded() + ")" : "N/A");

        MatchSummary ms = new MatchSummary();
        ms.setMatchId(match.getId());
        ms.setInningsNumber((short) 0);
        ms.setSummaryType("MATCH_REVIEW");
        ms.setHeadline(headline);
        ms.setSummaryText(reviewText);
        ms.setHighlightsJson(objectMapper.writeValueAsString(highlights));
        ms.setStatsJson(objectMapper.writeValueAsString(stats));
        ms.setSource(source);
        return toResponse(summaryRepository.save(ms));
    }

    @Transactional(readOnly = true)
    public List<MatchSummaryResponse> getMatchSummaries(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        return summaryRepository.findByMatchIdOrderByInningsNumberAsc(match.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @SuppressWarnings("unchecked")
    public MatchSummaryResponse toResponse(MatchSummary ms) {
        List<String> highlights;
        Map<String, Object> stats;
        try {
            highlights = objectMapper.readValue(ms.getHighlightsJson(), List.class);
        } catch (Exception e) {
            highlights = List.of();
        }
        try {
            stats = objectMapper.readValue(ms.getStatsJson(), Map.class);
        } catch (Exception e) {
            stats = Map.of();
        }
        return new MatchSummaryResponse(
                ms.getId(), ms.getMatchId(), ms.getInningsNumber(),
                ms.getSummaryType(), ms.getHeadline(), ms.getSummaryText(),
                highlights, stats, ms.getSource(), ms.getCreatedAt()
        );
    }
}
