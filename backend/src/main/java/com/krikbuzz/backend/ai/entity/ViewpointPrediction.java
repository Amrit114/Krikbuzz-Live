package com.krikbuzz.backend.ai.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "viewpoint_predictions")
@Getter
@Setter
@NoArgsConstructor
public class ViewpointPrediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "match_id")
    private Long matchId;

    @Column(name = "conversation_id")
    private Long conversationId;

    @Column(name = "subject_type", nullable = false, length = 30)
    private String subjectType;

    @Column(name = "predicted_viewpoint", nullable = false, length = 240)
    private String predictedViewpoint;

    @Column(name = "target_team_id")
    private Long targetTeamId;

    @Column(name = "target_value", length = 120)
    private String targetValue;

    @Column(name = "confidence_pct", nullable = false)
    private Short confidencePct = 60;

    @Column(columnDefinition = "TEXT")
    private String reasoning;

    @Column(name = "outcome_status", nullable = false, length = 20)
    private String outcomeStatus = "PENDING";

    @Column(name = "ai_historical_assessment", columnDefinition = "TEXT")
    private String aiHistoricalAssessment;

    @Column(name = "alignment_score")
    private Short alignmentScore;

    @Column(name = "actual_outcome", length = 240)
    private String actualOutcome;

    @Column(name = "points_awarded")
    private Integer pointsAwarded;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
