package com.krikbuzz.backend.ai.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "commentaries")
@Getter
@Setter
@NoArgsConstructor
public class Commentary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ball_id", nullable = false, unique = true)
    private Long ballId;

    @Column(name = "match_id", nullable = false)
    private Long matchId;

    @Column(name = "sequence_no", nullable = false)
    private Long sequenceNo;

    @Column(nullable = false, length = 600)
    private String text;

    @Column(nullable = false, length = 20)
    private String source = "FALLBACK";

    @Column(nullable = false, length = 20)
    private String status = "READY";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }
}
