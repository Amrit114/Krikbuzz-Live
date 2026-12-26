package com.krikbuzz.backend.arena.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "hand_cricket_turns")
@Getter
@Setter
@NoArgsConstructor
public class HandCricketTurn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "innings_number", nullable = false)
    private Short inningsNumber;

    @Column(name = "turn_number", nullable = false)
    private Integer turnNumber;

    @Column(name = "batter_user_id", nullable = false)
    private Long batterUserId;

    @Column(name = "bowler_user_id", nullable = false)
    private Long bowlerUserId;

    @Column(name = "batter_choice", nullable = false)
    private Short batterChoice;

    @Column(name = "bowler_choice", nullable = false)
    private Short bowlerChoice;

    @Column(name = "is_out", nullable = false)
    private boolean out;

    @Column(name = "runs_scored", nullable = false)
    private Short runsScored;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
