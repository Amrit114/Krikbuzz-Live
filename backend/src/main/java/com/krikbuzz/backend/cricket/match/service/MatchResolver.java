package com.krikbuzz.backend.cricket.match.service;

import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class MatchResolver {

    private final MatchRepository matchRepository;

    public MatchResolver(MatchRepository matchRepository) {
        this.matchRepository = matchRepository;
    }

    public CricketMatch resolve(String matchKey) {
        if (matchKey == null || matchKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Match identifier is required");
        }
        String key = matchKey.trim();
        return matchRepository.findBySlug(key)
                .or(() -> {
                    try {
                        Long id = Long.parseLong(key);
                        return matchRepository.findById(id);
                    } catch (NumberFormatException ignored) {
                        return java.util.Optional.empty();
                    }
                })
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Match not found: " + matchKey
                ));
    }

    public Long resolveId(String matchKey) {
        return resolve(matchKey).getId();
    }
}
