package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.BallPrediction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BallPredictionRepository extends JpaRepository<BallPrediction, Long> {
    List<BallPrediction> findByMatchIdAndTargetSeqAndStatus(Long matchId, Long targetSeq, String status);
    List<BallPrediction> findTop30ByUserIdOrderByCreatedAtDesc(Long userId);
    List<BallPrediction> findByStatus(String status);
    boolean existsByUserIdAndMatchIdAndTargetSeq(Long userId, Long matchId, Long targetSeq);
}
