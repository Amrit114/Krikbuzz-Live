package com.krikbuzz.backend.ai.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "match_summaries")
@Getter
@Setter
@NoArgsConstructor
public class MatchSummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false)
    private Long matchId;

    @Column(name = "innings_number", nullable = false)
    private Short inningsNumber = 0;

    @Column(name = "summary_type", nullable = false, length = 30)
    private String summaryType;

    @Column(nullable = false, length = 240)
    private String headline;

    @Column(name = "summary_text", nullable = false, columnDefinition = "TEXT")
    private String summaryText;

    @Column(name = "highlights_json", nullable = false, columnDefinition = "TEXT")
    private String highlightsJson;

    @Column(name = "stats_json", nullable = false, columnDefinition = "TEXT")
    private String statsJson;

    @Column(nullable = false, length = 20)
    private String source = "GROUNDED_ENGINE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
