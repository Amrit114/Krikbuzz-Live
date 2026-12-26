package com.krikbuzz.backend.arena.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "quiz_matches")
@Getter
@Setter
@NoArgsConstructor
public class QuizMatch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 15)
    private String difficulty = "EASY";

    @Column(name = "total_questions", nullable = false)
    private Short totalQuestions = 5;

    @Column(name = "correct_count", nullable = false)
    private Short correctCount = 0;

    @Column(name = "score_points", nullable = false)
    private Integer scorePoints = 0;

    @Column(nullable = false, length = 20)
    private String status = "IN_PROGRESS";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
