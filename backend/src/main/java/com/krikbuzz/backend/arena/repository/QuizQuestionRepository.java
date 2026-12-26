package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.QuizQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestion, Long> {
    List<QuizQuestion> findByDifficulty(String difficulty);
}
