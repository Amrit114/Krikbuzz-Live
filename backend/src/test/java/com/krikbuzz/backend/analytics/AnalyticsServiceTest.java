package com.krikbuzz.backend.analytics;

import com.krikbuzz.backend.analytics.service.AnalyticsService;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.*;
import com.krikbuzz.backend.scoring.service.ScoringService;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AnalyticsServiceTest {

    @Test
    void comparesTeamsStrictlyFromStoredCompletedMatches() {
        Team ind = new Team();
        ind.setId(1L);
        ind.setName("India");
        ind.setShortName("IND");

        Team aus = new Team();
        aus.setId(2L);
        aus.setName("Australia");
        aus.setShortName("AUS");

        CricketMatch m = new CricketMatch();
        m.setId(10L);
        m.setTeam1(ind);
        m.setTeam2(aus);
        m.setWinnerTeam(ind);
        m.setMatchType(MatchType.T20);
        m.setVenue("Mumbai");
        m.setStatus(MatchStatus.COMPLETED);

        InningsScorecard i1 = new InningsScorecard(1L, 1, 1L, "India", "IND", 2L, "Australia", "AUS",
                180, 5, 120, "20.0", 9.0, null, null, null, null, "COMPLETED",
                new ExtrasBreakdown(4, 2, 1, 1, 0), List.of(), List.of(), List.of(), List.of(), List.of(), List.of());
        InningsScorecard i2 = new InningsScorecard(2L, 2, 2L, "Australia", "AUS", 1L, "India", "IND",
                165, 8, 120, "20.0", 8.25, 181, 0.0, 16, 0, "COMPLETED",
                new ExtrasBreakdown(6, 4, 0, 2, 0), List.of(), List.of(), List.of(), List.of(), List.of(), List.of());
        MatchScorecardResponse sc = new MatchScorecardResponse(
                10L, "ind-aus-1", "IND vs AUS", "T20", "Mumbai", "COMPLETED", false,
                "India", "IND", "Australia", "AUS", "India", "India won by 15 runs", 2, 240L,
                null, null, null, 100.0, 0.0, "", List.of(i1, i2)
        );

        TeamRepository teamRepo = (TeamRepository) Proxy.newProxyInstance(
                TeamRepository.class.getClassLoader(),
                new Class<?>[]{TeamRepository.class},
                (proxy, method, args) -> "findAll".equals(method.getName()) ? List.of(ind, aus) : null
        );
        MatchRepository matchRepo = (MatchRepository) Proxy.newProxyInstance(
                MatchRepository.class.getClassLoader(),
                new Class<?>[]{MatchRepository.class},
                (proxy, method, args) -> "findByStatusOrderByCreatedAtDesc".equals(method.getName()) ? List.of(m) : null
        );
        ScoringService scoring = new ScoringService(null, null, null) {
            @Override
            public MatchScorecardResponse buildScorecard(CricketMatch match) {
                return sc;
            }
        };

        AnalyticsService service = new AnalyticsService(matchRepo, teamRepo, null, scoring);
        var res = service.compareTeams("IND", "AUS");

        assertEquals(1, res.headToHeadMatches());
        assertEquals(1, res.team1H2hWins());
        assertEquals(0, res.team2H2hWins());
        assertEquals(100.0, res.team1().winPct());
        assertEquals(180.0, res.team1().avgScore());
        assertEquals(165.0, res.team2().avgScore());
        assertEquals(List.of("W"), res.team1().recentForm());
        assertEquals(List.of("L"), res.team2().recentForm());
    }
}
