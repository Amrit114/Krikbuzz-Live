
package com.krikbuzz.backend.cricket.player.controller;

import com.krikbuzz.backend.cricket.player.dto.PlayerRequest;
import com.krikbuzz.backend.cricket.player.dto.PlayerResponse;
import com.krikbuzz.backend.cricket.player.service.PlayerService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/players")
public class PlayerController {

    private final PlayerService playerService;

    public PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @PostMapping
    public ResponseEntity<PlayerResponse> createPlayer(
            @Valid @RequestBody PlayerRequest request) {

        PlayerResponse response = playerService.createPlayer(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<PlayerResponse>> getAllPlayers(
            @RequestParam(required = false) Long teamId) {

        return ResponseEntity.ok(
                playerService.getAllPlayers(teamId)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<PlayerResponse> getPlayerById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                playerService.getPlayerById(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<PlayerResponse> updatePlayer(
            @PathVariable Long id,
            @Valid @RequestBody PlayerRequest request) {

        return ResponseEntity.ok(
                playerService.updatePlayer(id, request)
        );
    }
}
