package com.krikbuzz.backend.prediction.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "predictions")
@Getter
@Setter
@NoArgsConstructor
public class Prediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "match_id", nullable = false)
    private Long matchId;

    @Column(name = "innings_number", nullable = false)
    private Short inningsNumber;

    @Column(name = "over_number", nullable = false)
    private Integer overNumber;

    @Column(nullable = false, length = 10)
    private String bucket;

    @Column(name = "actual_runs")
    private Integer actualRuns;

    @Column
    private Integer points;

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "scored_at")
    private Instant scoredAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
