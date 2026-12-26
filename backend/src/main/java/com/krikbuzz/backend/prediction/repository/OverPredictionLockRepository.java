package com.krikbuzz.backend.prediction.repository;

import com.krikbuzz.backend.prediction.entity.OverPredictionLock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface OverPredictionLockRepository extends JpaRepository<OverPredictionLock, Long> {

    Optional<OverPredictionLock> findByMatchIdAndInningsNumberAndOverNumber(
            Long matchId, Short inningsNumber, Integer overNumber
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT l FROM OverPredictionLock l
            WHERE l.matchId = :matchId
              AND l.inningsNumber = :inningsNumber
              AND l.overNumber = :overNumber
            """)
    Optional<OverPredictionLock> findForUpdate(
            @Param("matchId") Long matchId,
            @Param("inningsNumber") Short inningsNumber,
            @Param("overNumber") Integer overNumber
    );
}
