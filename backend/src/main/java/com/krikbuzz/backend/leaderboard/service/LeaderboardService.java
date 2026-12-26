package com.krikbuzz.backend.leaderboard.service;

import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.prediction.dto.PredictionDtos.LeaderboardEntry;
import com.krikbuzz.backend.prediction.entity.Prediction;
import com.krikbuzz.backend.prediction.repository.PredictionRepository;
import com.krikbuzz.backend.scoring.service.ScoringService;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class LeaderboardService {

    private final PredictionRepository predictionRepository;
    private final UserRepository userRepository;
    private final MatchResolver matchResolver;

    public LeaderboardService(
            PredictionRepository predictionRepository,
            UserRepository userRepository,
            MatchResolver matchResolver) {
        this.predictionRepository = predictionRepository;
        this.userRepository = userRepository;
        this.matchResolver = matchResolver;
    }

    @Transactional(readOnly = true)
    public List<LeaderboardEntry> getMatchLeaderboard(String matchKey) {
        CricketMatch match = matchResolver.resolve(matchKey);
        List<Prediction> predictions = predictionRepository.findByMatchId(match.getId());
        return rankPredictions(predictions);
    }

    @Transactional(readOnly = true)
    public LeaderboardEntry getUserPosition(String matchKey, Long userId) {
        List<LeaderboardEntry> board = getMatchLeaderboard(matchKey);
        return board.stream()
                .filter(e -> e.userId().equals(userId))
                .findFirst()
                .orElse(null);
    }

    private List<LeaderboardEntry> rankPredictions(List<Prediction> predictions) {
        Map<Long, Agg> map = new HashMap<>();
        for (Prediction p : predictions) {
            Agg agg = map.computeIfAbsent(p.getUserId(), Agg::new);
            agg.total++;
            if ("SCORED".equals(p.getStatus())) {
                int pts = p.getPoints() != null ? p.getPoints() : 0;
                agg.points += pts;
                agg.scored++;
                if (pts == 10) agg.exact++;
                else if (pts == 3) agg.adjacent++;
                else agg.misses++;
            } else {
                agg.pending++;
            }
        }

        if (map.isEmpty()) return List.of();

        Map<Long, String> names = new HashMap<>();
        for (User u : userRepository.findAllById(map.keySet())) {
            names.put(u.getId(), u.getDisplayName());
        }

        List<Agg> sorted = new ArrayList<>(map.values());
        sorted.sort(Comparator
                .comparingInt((Agg a) -> a.points).reversed()
                .thenComparingInt((Agg a) -> a.exact).reversed()
                .thenComparingInt((Agg a) -> a.scored).reversed()
                .thenComparingLong(a -> a.userId));

        List<LeaderboardEntry> result = new ArrayList<>();
        int rank = 1;
        for (Agg a : sorted) {
            double acc = a.scored == 0 ? 0.0 : ScoringService.round2((a.exact * 100.0) / a.scored);
            result.add(new LeaderboardEntry(
                    rank++,
                    a.userId,
                    names.getOrDefault(a.userId, "Fan #" + a.userId),
                    a.points,
                    a.total,
                    a.exact,
                    a.adjacent,
                    a.misses,
                    a.pending,
                    acc
            ));
        }
        return result;
    }

    private static final class Agg {
        final Long userId;
        int points, total, scored, exact, adjacent, misses, pending;
        Agg(Long userId) { this.userId = userId; }
    }
}
