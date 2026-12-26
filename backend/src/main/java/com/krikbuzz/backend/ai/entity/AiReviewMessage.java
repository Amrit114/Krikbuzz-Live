package com.krikbuzz.backend.ai.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "ai_review_messages")
@Getter
@Setter
@NoArgsConstructor
public class AiReviewMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false)
    private Long conversationId;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "grounded_match_ids", length = 200)
    private String groundedMatchIds;

    @Column(name = "chart_payload_json", columnDefinition = "TEXT")
    private String chartPayloadJson;

    @Column(name = "cited_stats_json", columnDefinition = "TEXT")
    private String citedStatsJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
