package com.krikbuzz.backend.ai.repository;

import com.krikbuzz.backend.ai.entity.ViewpointPrediction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ViewpointPredictionRepository extends JpaRepository<ViewpointPrediction, Long> {
    List<ViewpointPrediction> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ViewpointPrediction> findByMatchIdOrderByCreatedAtDesc(Long matchId);
    List<ViewpointPrediction> findByMatchIdAndOutcomeStatus(Long matchId, String outcomeStatus);
    long countByUserId(Long userId);
}
