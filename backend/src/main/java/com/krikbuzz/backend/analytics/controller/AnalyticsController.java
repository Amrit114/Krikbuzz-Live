package com.krikbuzz.backend.analytics.controller;

import com.krikbuzz.backend.analytics.service.AnalyticsService;
import com.krikbuzz.backend.analytics.service.AnalyticsService.PlayerComparisonEntry;
import com.krikbuzz.backend.analytics.service.AnalyticsService.TeamComparisonResponse;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/compare/teams")
    public TeamComparisonResponse compareTeams(
            @RequestParam String team1,
            @RequestParam String team2) {
        return analyticsService.compareTeams(team1, team2);
    }

    @GetMapping("/compare/players")
    public List<PlayerComparisonEntry> comparePlayers(
            @RequestParam List<Long> playerIds) {
        return analyticsService.comparePlayers(playerIds);
    }
}
