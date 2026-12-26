package com.krikbuzz.backend.ai.repository;

import com.krikbuzz.backend.ai.entity.Commentary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CommentaryRepository extends JpaRepository<Commentary, Long> {
    Optional<Commentary> findByBallId(Long ballId);
    List<Commentary> findByMatchIdOrderBySequenceNoDesc(Long matchId);
    List<Commentary> findByMatchIdOrderBySequenceNoAsc(Long matchId);
    boolean existsByBallId(Long ballId);
}
