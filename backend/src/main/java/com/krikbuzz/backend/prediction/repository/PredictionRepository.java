package com.krikbuzz.backend.prediction.repository;

import com.krikbuzz.backend.prediction.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PredictionRepository extends JpaRepository<Prediction, Long> {

    Optional<Prediction> findByUserIdAndMatchIdAndInningsNumberAndOverNumber(
            Long userId, Long matchId, Short inningsNumber, Integer overNumber
    );

    List<Prediction> findByMatchIdAndInningsNumberAndOverNumber(
            Long matchId, Short inningsNumber, Integer overNumber
    );

    List<Prediction> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Prediction> findByUserIdAndMatchIdOrderByCreatedAtDesc(Long userId, Long matchId);

    List<Prediction> findByMatchId(Long matchId);

    long countByUserId(Long userId);

    long countByMatchId(Long matchId);
}
