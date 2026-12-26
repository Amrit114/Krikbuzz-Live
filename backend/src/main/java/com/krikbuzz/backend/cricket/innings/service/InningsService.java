
package com.krikbuzz.backend.cricket.innings.service;

import com.krikbuzz.backend.cricket.innings.dto.InningsRequest;
import com.krikbuzz.backend.cricket.innings.dto.InningsResponse;
import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class InningsService {

    private final InningsRepository inningsRepository;
    private final MatchRepository matchRepository;

    public InningsService(
            InningsRepository inningsRepository,
            MatchRepository matchRepository) {

        this.inningsRepository = inningsRepository;
        this.matchRepository = matchRepository;
    }

    @Transactional
    public InningsResponse createInnings(
            Long matchId,
            InningsRequest request) {

        CricketMatch match = getMatch(matchId);

        if (match.getStatus() != MatchStatus.LIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Innings can only be created for a LIVE match"
            );
        }

        Short inningsNumber = request.inningsNumber();

        int maximumInnings =
                match.getMatchType() == MatchType.TEST ? 4 : 2;

        if (inningsNumber < 1 || inningsNumber > maximumInnings) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid innings number for this match format"
            );
        }

        if (inningsRepository.existsByMatch_IdAndInningsNumber(
                matchId, inningsNumber)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This innings already exists"
            );
        }

        Team battingTeam;

        if (match.getTeam1().getId()
                .equals(request.battingTeamId())) {

            battingTeam = match.getTeam1();

        } else if (match.getTeam2().getId()
                .equals(request.battingTeamId())) {

            battingTeam = match.getTeam2();

        } else {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Batting team must belong to this match"
            );
        }

        Team bowlingTeam =
                battingTeam.getId().equals(match.getTeam1().getId())
                        ? match.getTeam2()
                        : match.getTeam1();

        MatchInnings innings = new MatchInnings();

        innings.setMatch(match);
        innings.setInningsNumber(inningsNumber);
        innings.setBattingTeam(battingTeam);
        innings.setBowlingTeam(bowlingTeam);
        innings.setTotalRuns(0);
        innings.setWickets(0);
        innings.setLegalBalls(0);
        innings.setExtras(0);
        innings.setStatus(InningsStatus.IN_PROGRESS);

        MatchInnings saved = inningsRepository.save(innings);

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<InningsResponse> getMatchInnings(Long matchId) {

        getMatch(matchId);

        return inningsRepository
                .findByMatch_IdOrderByInningsNumberAsc(matchId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public InningsResponse getInningsById(Long inningsId) {

        MatchInnings innings = getInnings(inningsId);

        return mapToResponse(innings);
    }

    @Transactional
    public InningsResponse completeInnings(Long inningsId) {

        MatchInnings innings = getInnings(inningsId);

        if (innings.getStatus() != InningsStatus.IN_PROGRESS) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only an in-progress innings can be completed"
            );
        }

        innings.setStatus(InningsStatus.COMPLETED);

        return mapToResponse(inningsRepository.save(innings));
    }

    private CricketMatch getMatch(Long id) {

        return matchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Match not found"
                ));
    }

    private MatchInnings getInnings(Long id) {

        return inningsRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Innings not found"
                ));
    }

    private InningsResponse mapToResponse(MatchInnings innings) {

        int legalBalls = innings.getLegalBalls();

        String overs = (legalBalls / 6) + "." + (legalBalls % 6);

        double runRate = legalBalls == 0
                ? 0.0
                : Math.round(
                (innings.getTotalRuns() * 6.0 / legalBalls) * 100.0
        ) / 100.0;

        return new InningsResponse(
                innings.getId(),
                innings.getMatch().getId(),
                innings.getInningsNumber(),
                innings.getBattingTeam().getId(),
                innings.getBattingTeam().getName(),
                innings.getBowlingTeam().getId(),
                innings.getBowlingTeam().getName(),
                innings.getTotalRuns(),
                innings.getWickets(),
                legalBalls,
                overs,
                runRate,
                innings.getExtras(),
                innings.getStatus(),
                innings.getCreatedAt()
        );
    }
}
