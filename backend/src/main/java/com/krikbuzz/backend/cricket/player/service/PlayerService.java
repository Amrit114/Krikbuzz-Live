
package com.krikbuzz.backend.cricket.player.service;

import com.krikbuzz.backend.cricket.player.dto.PlayerRequest;
import com.krikbuzz.backend.cricket.player.dto.PlayerResponse;
import com.krikbuzz.backend.cricket.player.entity.Player;
import com.krikbuzz.backend.cricket.player.repository.PlayerRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class PlayerService {

    private final PlayerRepository playerRepository;
    private final TeamRepository teamRepository;

    public PlayerService(
            PlayerRepository playerRepository,
            TeamRepository teamRepository) {

        this.playerRepository = playerRepository;
        this.teamRepository = teamRepository;
    }

    @Transactional
    public PlayerResponse createPlayer(PlayerRequest request) {

        Team team = getTeam(request.teamId());

        Player player = new Player();

        player.setFullName(request.fullName().trim());
        player.setRole(request.role());
        player.setBattingStyle(normalize(request.battingStyle()));
        player.setBowlingStyle(normalize(request.bowlingStyle()));
        player.setTeam(team);

        Player savedPlayer = playerRepository.save(player);

        return mapToResponse(savedPlayer);
    }

    @Transactional(readOnly = true)
    public List<PlayerResponse> getAllPlayers(Long teamId) {

        List<Player> players;

        if (teamId != null) {
            getTeam(teamId);

            players = playerRepository
                    .findByTeam_IdOrderByFullNameAsc(teamId);
        } else {
            players = playerRepository
                    .findAllByOrderByFullNameAsc();
        }

        return players.stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PlayerResponse getPlayerById(Long id) {

        Player player = playerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Player not found"
                ));

        return mapToResponse(player);
    }

    @Transactional
    public PlayerResponse updatePlayer(
            Long id,
            PlayerRequest request) {

        Player player = playerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Player not found"
                ));

        Team team = getTeam(request.teamId());

        player.setFullName(request.fullName().trim());
        player.setRole(request.role());
        player.setBattingStyle(normalize(request.battingStyle()));
        player.setBowlingStyle(normalize(request.bowlingStyle()));
        player.setTeam(team);

        Player updatedPlayer = playerRepository.save(player);

        return mapToResponse(updatedPlayer);
    }

    private Team getTeam(Long teamId) {

        return teamRepository.findById(teamId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Team not found"
                ));
    }

    private String normalize(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private PlayerResponse mapToResponse(Player player) {

        Team team = player.getTeam();

        return new PlayerResponse(
                player.getId(),
                player.getFullName(),
                player.getRole(),
                player.getBattingStyle(),
                player.getBowlingStyle(),
                team != null ? team.getId() : null,
                team != null ? team.getName() : null,
                team != null ? team.getShortName() : null,
                player.getCreatedAt()
        );
    }
}
