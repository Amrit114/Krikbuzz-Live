package com.krikbuzz.backend.arena.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "quiz_questions")
@Getter
@Setter
@NoArgsConstructor
public class QuizQuestion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 400)
    private String question;

    @Column(name = "option_a", nullable = false, length = 160)
    private String optionA;

    @Column(name = "option_b", nullable = false, length = 160)
    private String optionB;

    @Column(name = "option_c", nullable = false, length = 160)
    private String optionC;

    @Column(name = "option_d", nullable = false, length = 160)
    private String optionD;

    @Column(name = "correct_option", nullable = false, length = 1)
    private String correctOption;

    @Column(nullable = false, length = 15)
    private String difficulty;

    @Column(nullable = false, length = 40)
    private String category;

    @Column(name = "source_note", nullable = false, length = 180)
    private String sourceNote;
}
