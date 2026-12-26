package com.krikbuzz.backend.arena.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "hand_cricket_rooms")
@Getter
@Setter
@NoArgsConstructor
public class HandCricketRoom {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", nullable = false, unique = true, length = 12)
    private String roomCode;

    @Column(name = "is_private", nullable = false)
    private boolean isPrivate = false;

    @Column(name = "host_user_id", nullable = false)
    private Long hostUserId;

    @Column(name = "guest_user_id")
    private Long guestUserId;

    @Column(nullable = false, length = 20)
    private String status = "WAITING";

    @Column(name = "max_wickets", nullable = false)
    private Short maxWickets = 2;

    @Column(name = "innings1_batter_id")
    private Long innings1BatterId;

    @Column(name = "innings1_runs", nullable = false)
    private Integer innings1Runs = 0;

    @Column(name = "innings1_wickets", nullable = false)
    private Short innings1Wickets = 0;

    @Column(name = "innings2_runs", nullable = false)
    private Integer innings2Runs = 0;

    @Column(name = "innings2_wickets", nullable = false)
    private Short innings2Wickets = 0;

    @Column(name = "pending_bat_choice")
    private Short pendingBatChoice;

    @Column(name = "pending_bowl_choice")
    private Short pendingBowlChoice;

    @Column(name = "last_event_text", length = 255)
    private String lastEventText;

    @Column(name = "winner_user_id")
    private Long winnerUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
