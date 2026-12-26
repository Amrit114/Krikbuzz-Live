
package com.krikbuzz.backend.cricket.innings.controller;

import com.krikbuzz.backend.cricket.innings.dto.InningsRequest;
import com.krikbuzz.backend.cricket.innings.dto.InningsResponse;
import com.krikbuzz.backend.cricket.innings.service.InningsService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class InningsController {

    private final InningsService inningsService;

    public InningsController(InningsService inningsService) {
        this.inningsService = inningsService;
    }

    @PostMapping("/api/matches/{matchId}/innings")
    public ResponseEntity<InningsResponse> createInnings(
            @PathVariable Long matchId,
            @Valid @RequestBody InningsRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(inningsService.createInnings(matchId, request));
    }

    @GetMapping("/api/matches/{matchId}/innings")
    public ResponseEntity<List<InningsResponse>> getMatchInnings(
            @PathVariable Long matchId) {

        return ResponseEntity.ok(
                inningsService.getMatchInnings(matchId)
        );
    }

    @GetMapping("/api/innings/{inningsId}")
    public ResponseEntity<InningsResponse> getInningsById(
            @PathVariable Long inningsId) {

        return ResponseEntity.ok(
                inningsService.getInningsById(inningsId)
        );
    }

    @PatchMapping("/api/innings/{inningsId}/complete")
    public ResponseEntity<InningsResponse> completeInnings(
            @PathVariable Long inningsId) {

        return ResponseEntity.ok(
                inningsService.completeInnings(inningsId)
        );
    }
}
