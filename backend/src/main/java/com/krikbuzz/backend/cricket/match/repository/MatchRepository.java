package com.krikbuzz.backend.cricket.match.repository;

import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MatchRepository extends JpaRepository<CricketMatch, Long> {

    List<CricketMatch> findAllByOrderByCreatedAtDesc();

    List<CricketMatch> findByStatusOrderByScheduledAtAsc(MatchStatus status);

    List<CricketMatch> findByStatusOrderByCreatedAtDesc(MatchStatus status);

    Optional<CricketMatch> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM CricketMatch m WHERE m.id = :id")
    Optional<CricketMatch> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT m FROM CricketMatch m
            WHERE m.status = :status
              AND ((UPPER(m.team1.shortName) = UPPER(:t1) AND UPPER(m.team2.shortName) = UPPER(:t2))
                OR (UPPER(m.team1.shortName) = UPPER(:t2) AND UPPER(m.team2.shortName) = UPPER(:t1)))
            ORDER BY m.createdAt DESC
            """)
    List<CricketMatch> findHeadToHead(
            @Param("t1") String team1Short,
            @Param("t2") String team2Short,
            @Param("status") MatchStatus status
    );
}
