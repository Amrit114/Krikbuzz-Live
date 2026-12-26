package com.krikbuzz.backend.cricket.ball.repository;

import com.krikbuzz.backend.cricket.ball.entity.BallEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BallRepository extends JpaRepository<BallEvent, Long> {

    @Query("""
            SELECT COALESCE(MAX(b.sequenceNo), 0)
            FROM BallEvent b
            WHERE b.match.id = :matchId
            """)
    Long findMaxSequenceNo(@Param("matchId") Long matchId);

    @Query("""
            SELECT COALESCE(MAX(b.deliveryInOver), 0)
            FROM BallEvent b
            WHERE b.innings.id = :inningsId
            AND b.overNumber = :overNumber
            """)
    Short findMaxDeliveryInOver(
            @Param("inningsId") Long inningsId,
            @Param("overNumber") Short overNumber
    );

    @Query("""
            SELECT COALESCE(SUM(b.totalRuns), 0)
            FROM BallEvent b
            WHERE b.match.id = :matchId
              AND b.innings.inningsNumber = :inningsNumber
              AND b.overNumber = :overNumber
            """)
    Long sumRunsForOver(
            @Param("matchId") Long matchId,
            @Param("inningsNumber") Short inningsNumber,
            @Param("overNumber") Short overNumber
    );

    @Query("""
            SELECT COUNT(b)
            FROM BallEvent b
            WHERE b.match.id = :matchId
              AND b.innings.inningsNumber = :inningsNumber
              AND b.overNumber = :overNumber
            """)
    Long countBallsInOver(
            @Param("matchId") Long matchId,
            @Param("inningsNumber") Short inningsNumber,
            @Param("overNumber") Short overNumber
    );

    List<BallEvent> findByMatch_IdOrderBySequenceNoAsc(Long matchId);

    List<BallEvent> findByMatch_IdAndSequenceNoGreaterThanOrderBySequenceNoAsc(
            Long matchId,
            Long sinceSeq
    );

    List<BallEvent> findByMatch_IdAndSequenceNoGreaterThanAndSequenceNoLessThanEqualOrderBySequenceNoAsc(
            Long matchId,
            Long sinceSeq,
            Long boundarySeq
    );

    List<BallEvent> findByInnings_IdOrderBySequenceNoAsc(Long inningsId);

    List<BallEvent> findByInnings_IdAndOverNumberOrderBySequenceNoAsc(Long inningsId, Short overNumber);

    List<BallEvent> findTop12ByMatch_IdOrderBySequenceNoDesc(Long matchId);

    long countByMatch_Id(Long matchId);
}
