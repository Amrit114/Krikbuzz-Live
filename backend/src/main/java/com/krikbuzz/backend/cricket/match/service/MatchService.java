package com.krikbuzz.backend.cricket.match.service;

import com.krikbuzz.backend.cricket.match.dto.MatchRequest;
import com.krikbuzz.backend.cricket.match.dto.MatchResponse;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class MatchService {

    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final MatchResolver matchResolver;

    public MatchService(
            MatchRepository matchRepository,
            TeamRepository teamRepository,
            MatchResolver matchResolver) {
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.matchResolver = matchResolver;
    }

    @Transactional
    public MatchResponse createMatch(MatchRequest request) {
        validateDifferentTeams(request.team1Id(), request.team2Id());
        Team team1 = getTeam(request.team1Id());
        Team team2 = getTeam(request.team2Id());

        CricketMatch match = new CricketMatch();
        match.setSlug(generateSlug(team1.getShortName(), team2.getShortName()));
        match.setTitle(request.title().trim());
        match.setMatchType(request.matchType());
        match.setTeam1(team1);
        match.setTeam2(team2);
        match.setVenue(normalize(request.venue()));
        match.setScheduledAt(request.scheduledAt());
        match.setStatus(MatchStatus.SCHEDULED);
        match.setDemo(false);

        return mapToResponse(matchRepository.save(match));
    }

    @Transactional(readOnly = true)
    public List<MatchResponse> getAllMatches(MatchStatus status) {
        List<CricketMatch> matches = status == null
                ? matchRepository.findAllByOrderByCreatedAtDesc()
                : matchRepository.findByStatusOrderByScheduledAtAsc(status);

        return matches.stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchByKey(String matchKey) {
        return mapToResponse(matchResolver.resolve(matchKey));
    }

    @Transactional(readOnly = true)
    public MatchResponse getMatchById(Long id) {
        return mapToResponse(getMatch(id));
    }

    @Transactional
    public MatchResponse updateMatch(Long id, MatchRequest request) {
        CricketMatch match = getMatch(id);
        if (match.getStatus() != MatchStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled matches can be edited");
        }
        validateDifferentTeams(request.team1Id(), request.team2Id());
        match.setTitle(request.title().trim());
        match.setMatchType(request.matchType());
        match.setTeam1(getTeam(request.team1Id()));
        match.setTeam2(getTeam(request.team2Id()));
        match.setVenue(normalize(request.venue()));
        match.setScheduledAt(request.scheduledAt());
        return mapToResponse(matchRepository.save(match));
    }

    @Transactional
    public MatchResponse updateMatchStatus(Long id, MatchStatus newStatus) {
        CricketMatch match = getMatch(id);
        MatchStatus currentStatus = match.getStatus();

        boolean validTransition =
                (currentStatus == MatchStatus.SCHEDULED
                        && (newStatus == MatchStatus.LIVE || newStatus == MatchStatus.ABANDONED))
                        || (currentStatus == MatchStatus.LIVE
                        && (newStatus == MatchStatus.COMPLETED || newStatus == MatchStatus.ABANDONED));

        if (!validTransition) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid match status transition from " + currentStatus + " to " + newStatus
            );
        }
        match.setStatus(newStatus);
        return mapToResponse(matchRepository.save(match));
    }

    private CricketMatch getMatch(Long id) {
        return matchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match not found"));
    }

    private Team getTeam(Long id) {
        return teamRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found"));
    }

    private void validateDifferentTeams(Long team1Id, Long team2Id) {
        if (team1Id.equals(team2Id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A team cannot play against itself");
        }
    }

    private String generateSlug(String s1, String s2) {
        String base = (s1 + "-vs-" + s2 + "-" + UUID.randomUUID().toString().substring(0, 6)).toLowerCase();
        return base.replaceAll("[^a-z0-9-]", "");
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    public MatchResponse mapToResponse(CricketMatch match) {
        Team team1 = match.getTeam1();
        Team team2 = match.getTeam2();
        Team winner = match.getWinnerTeam();
        return new MatchResponse(
                match.getId(),
                match.getSlug(),
                match.getTitle(),
                match.getMatchType(),
                team1.getId(),
                team1.getName(),
                team1.getShortName(),
                team2.getId(),
                team2.getName(),
                team2.getShortName(),
                match.getVenue(),
                match.getScheduledAt(),
                match.getStatus(),
                match.isDemo(),
                winner == null ? null : winner.getId(),
                winner == null ? null : winner.getName(),
                match.getResultSummary(),
                match.getProvenance(),
                match.getCreatedAt()
        );
    }
}
