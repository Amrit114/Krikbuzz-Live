package com.krikbuzz.backend.cricket.match.controller;

import com.krikbuzz.backend.cricket.match.dto.MatchRequest;
import com.krikbuzz.backend.cricket.match.dto.MatchResponse;
import com.krikbuzz.backend.cricket.match.dto.MatchStatusRequest;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.service.MatchService;
import com.krikbuzz.backend.scoring.dto.ScorecardDtos.MatchScorecardResponse;
import com.krikbuzz.backend.scoring.service.ScoringService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchService matchService;
    private final ScoringService scoringService;

    public MatchController(MatchService matchService, ScoringService scoringService) {
        this.matchService = matchService;
        this.scoringService = scoringService;
    }

    @PostMapping
    public ResponseEntity<MatchResponse> createMatch(@Valid @RequestBody MatchRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(matchService.createMatch(request));
    }

    @GetMapping
    public ResponseEntity<List<MatchResponse>> getAllMatches(
            @RequestParam(required = false) MatchStatus status) {
        return ResponseEntity.ok(matchService.getAllMatches(status));
    }

    @GetMapping("/{matchKey}")
    public ResponseEntity<MatchResponse> getMatch(@PathVariable String matchKey) {
        return ResponseEntity.ok(matchService.getMatchByKey(matchKey));
    }

    @GetMapping("/{matchKey}/scorecard")
    public ResponseEntity<MatchScorecardResponse> getScorecard(@PathVariable String matchKey) {
        return ResponseEntity.ok(scoringService.getScorecard(matchKey));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MatchResponse> updateMatch(
            @PathVariable Long id,
            @Valid @RequestBody MatchRequest request) {
        return ResponseEntity.ok(matchService.updateMatch(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<MatchResponse> updateMatchStatus(
            @PathVariable Long id,
            @Valid @RequestBody MatchStatusRequest request) {
        return ResponseEntity.ok(matchService.updateMatchStatus(id, request.status()));
    }
}
