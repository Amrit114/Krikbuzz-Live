package com.krikbuzz.backend.prediction.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "over_prediction_locks")
@Getter
@Setter
@NoArgsConstructor
public class OverPredictionLock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false)
    private Long matchId;

    @Column(name = "innings_number", nullable = false)
    private Short inningsNumber;

    @Column(name = "over_number", nullable = false)
    private Integer overNumber;

    @Column(nullable = false, length = 20)
    private String status = "OPEN";

    @Column(name = "actual_runs")
    private Integer actualRuns;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "scored_at")
    private Instant scoredAt;
}
