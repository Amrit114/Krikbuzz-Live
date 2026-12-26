
package com.krikbuzz.backend.cricket.ball.entity;

import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.player.entity.Player;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "ball_events")
@Getter
@Setter
@NoArgsConstructor
public class BallEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "match_id", nullable = false)
    private CricketMatch match;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "innings_id", nullable = false)
    private MatchInnings innings;

    @Column(name = "sequence_no", nullable = false)
    private Long sequenceNo;

    @Column(name = "over_number", nullable = false)
    private Short overNumber;

    @Column(name = "delivery_in_over", nullable = false)
    private Short deliveryInOver;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "striker_id", nullable = false)
    private Player striker;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "non_striker_id", nullable = false)
    private Player nonStriker;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bowler_id", nullable = false)
    private Player bowler;

    @Column(name = "batter_runs", nullable = false)
    private Short batterRuns;

    @Column(name = "extras", nullable = false)
    private Short extras;

    @Column(name = "total_runs", nullable = false)
    private Short totalRuns;

    @Enumerated(EnumType.STRING)
    @Column(name = "extra_type", length = 20)
    private ExtraType extraType;

    @Column(name = "is_legal_delivery", nullable = false)
    private Boolean legalDelivery;

    @Column(name = "is_wicket", nullable = false)
    private Boolean wicket;

    @Enumerated(EnumType.STRING)
    @Column(name = "wicket_type", length = 30)
    private WicketType wicketType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dismissed_player_id")
    private Player dismissedPlayer;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @PrePersist
    public void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
