package com.krikbuzz.backend.arena.repository;

import com.krikbuzz.backend.arena.entity.QuizAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizAnswerRepository extends JpaRepository<QuizAnswer, Long> {
    boolean existsByQuizMatchIdAndQuestionId(Long quizMatchId, Long questionId);
    List<QuizAnswer> findByQuizMatchId(Long quizMatchId);
}
