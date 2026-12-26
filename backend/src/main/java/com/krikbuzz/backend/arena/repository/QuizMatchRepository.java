package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.QuizMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizMatchRepository extends JpaRepository<QuizMatch, Long> {
    List<QuizMatch> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
    List<QuizMatch> findByStatus(String status);
}
