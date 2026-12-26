
package com.krikbuzz.backend.cricket.team.service;

import com.krikbuzz.backend.cricket.team.dto.TeamRequest;
import com.krikbuzz.backend.cricket.team.dto.TeamResponse;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class TeamService {

    private final TeamRepository teamRepository;

    public TeamService(TeamRepository teamRepository) {
        this.teamRepository = teamRepository;
    }

    @Transactional
    public TeamResponse createTeam(TeamRequest request) {

        String name = request.name().trim();
        String shortName = request.shortName()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (teamRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Team name already exists"
            );
        }

        if (teamRepository.existsByShortNameIgnoreCase(shortName)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Team short name already exists"
            );
        }

        Team team = new Team();

        team.setName(name);
        team.setShortName(shortName);
        team.setCountry(normalizeCountry(request.country()));

        Team savedTeam = teamRepository.save(team);

        return mapToResponse(savedTeam);
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> getAllTeams() {

        return teamRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TeamResponse getTeamById(Long id) {

        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Team not found"
                ));

        return mapToResponse(team);
    }

    @Transactional
    public TeamResponse updateTeam(Long id, TeamRequest request) {

        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Team not found"
                ));

        String name = request.name().trim();
        String shortName = request.shortName()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (teamRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Team name already exists"
            );
        }

        if (teamRepository.existsByShortNameIgnoreCaseAndIdNot(
                shortName, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Team short name already exists"
            );
        }

        team.setName(name);
        team.setShortName(shortName);
        team.setCountry(normalizeCountry(request.country()));

        Team updatedTeam = teamRepository.save(team);

        return mapToResponse(updatedTeam);
    }

    private String normalizeCountry(String country) {
        if (country == null || country.isBlank()) {
            return null;
        }

        return country.trim();
    }

    private TeamResponse mapToResponse(Team team) {

        return new TeamResponse(
                team.getId(),
                team.getName(),
                team.getShortName(),
                team.getCountry(),
                team.getCreatedAt()
        );
    }
}
