package com.krikbuzz.backend.ai.repository;

import com.krikbuzz.backend.ai.entity.MatchSummary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MatchSummaryRepository extends JpaRepository<MatchSummary, Long> {
    List<MatchSummary> findByMatchIdOrderByInningsNumberAsc(Long matchId);
    Optional<MatchSummary> findByMatchIdAndInningsNumberAndSummaryType(Long matchId, Short inningsNumber, String summaryType);
}
