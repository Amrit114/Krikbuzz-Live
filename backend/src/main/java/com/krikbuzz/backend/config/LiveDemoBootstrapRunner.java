package com.krikbuzz.backend.config;

import com.krikbuzz.backend.cricket.innings.entity.InningsStatus;
import com.krikbuzz.backend.cricket.innings.entity.MatchInnings;
import com.krikbuzz.backend.cricket.innings.repository.InningsRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.entity.MatchType;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.player.entity.Player;
import com.krikbuzz.backend.cricket.player.entity.PlayerRole;
import com.krikbuzz.backend.cricket.player.repository.PlayerRepository;
import com.krikbuzz.backend.cricket.team.entity.Team;
import com.krikbuzz.backend.cricket.team.repository.TeamRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Ensures the mandatory always-live `demo` simulator match exists in all environments
 * WITHOUT seeding fake users, fake admin credentials, fake chat, fake leaderboard entries,
 * or synthetic historical match records.
 */
@Component
@Order(2)
public class LiveDemoBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(LiveDemoBootstrapRunner.class);

    private final boolean enabled;
    private final String demoSlug;
    private final TeamRepository teamRepository;
    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;

    public LiveDemoBootstrapRunner(
            @Value("${app.live-demo.bootstrap-enabled:true}") boolean enabled,
            @Value("${app.simulator.demo-slug:demo}") String demoSlug,
            TeamRepository teamRepository,
            PlayerRepository playerRepository,
            MatchRepository matchRepository,
            InningsRepository inningsRepository) {
        this.enabled = enabled;
        this.demoSlug = demoSlug;
        this.teamRepository = teamRepository;
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || matchRepository.existsBySlug(demoSlug)) {
            return;
        }

        Team ind = ensureTeam("India", "IND", "India");
        Team aus = ensureTeam("Australia", "AUS", "Australia");
        ensureTeam("England", "ENG", "England");
        ensureTeam("South Africa", "SA", "South Africa");

        ensureMinimumSquad(ind, List.of(
                new P("IND Batter 1", PlayerRole.BATTER), new P("IND Batter 2", PlayerRole.BATTER),
                new P("IND Batter 3", PlayerRole.BATTER), new P("IND Keeper", PlayerRole.WICKET_KEEPER),
                new P("IND All-Rounder 1", PlayerRole.ALL_ROUNDER), new P("IND All-Rounder 2", PlayerRole.ALL_ROUNDER),
                new P("IND Bowler 1", PlayerRole.BOWLER), new P("IND Bowler 2", PlayerRole.BOWLER),
                new P("IND Bowler 3", PlayerRole.BOWLER), new P("IND Bowler 4", PlayerRole.BOWLER),
                new P("IND Bowler 5", PlayerRole.BOWLER)
        ));
        ensureMinimumSquad(aus, List.of(
                new P("AUS Batter 1", PlayerRole.BATTER), new P("AUS Batter 2", PlayerRole.BATTER),
                new P("AUS Batter 3", PlayerRole.BATTER), new P("AUS Keeper", PlayerRole.WICKET_KEEPER),
                new P("AUS All-Rounder 1", PlayerRole.ALL_ROUNDER), new P("AUS All-Rounder 2", PlayerRole.ALL_ROUNDER),
                new P("AUS Bowler 1", PlayerRole.BOWLER), new P("AUS Bowler 2", PlayerRole.BOWLER),
                new P("AUS Bowler 3", PlayerRole.BOWLER), new P("AUS Bowler 4", PlayerRole.BOWLER),
                new P("AUS Bowler 5", PlayerRole.BOWLER)
        ));

        CricketMatch demo = new CricketMatch();
        demo.setSlug(demoSlug);
        demo.setTitle("IND vs AUS — Live Demo T20 (Simulated)");
        demo.setMatchType(MatchType.T20);
        demo.setTeam1(ind);
        demo.setTeam2(aus);
        demo.setVenue("Simulated Match Centre");
        demo.setScheduledAt(Instant.now());
        demo.setStatus(MatchStatus.LIVE);
        demo.setDemo(true);
        demo.setProvenance("SIMULATED_DEMO");
        CricketMatch savedDemo = matchRepository.save(demo);

        MatchInnings inn1 = new MatchInnings();
        inn1.setMatch(savedDemo);
        inn1.setInningsNumber((short) 1);
        inn1.setBattingTeam(ind);
        inn1.setBowlingTeam(aus);
        inn1.setStatus(InningsStatus.IN_PROGRESS);
        inningsRepository.save(inn1);

        log.info("Initialized clean always-live simulated demo match '{}' (no fake users or historical data).", demoSlug);
    }

    private Team ensureTeam(String name, String shortName, String country) {
        return teamRepository.findAll().stream()
                .filter(t -> t.getShortName().equalsIgnoreCase(shortName))
                .findFirst()
                .orElseGet(() -> {
                    Team t = new Team();
                    t.setName(name);
                    t.setShortName(shortName);
                    t.setCountry(country);
                    return teamRepository.save(t);
                });
    }

    private void ensureMinimumSquad(Team team, List<P> seeds) {
        if (playerRepository.findByTeam_IdOrderByFullNameAsc(team.getId()).size() >= 6) return;
        for (P s : seeds) {
            Player p = new Player();
            p.setTeam(team);
            p.setFullName(s.name);
            p.setRole(s.role);
            p.setBattingStyle("Right-hand bat");
            p.setBowlingStyle("Right-arm medium");
            playerRepository.save(p);
        }
    }

    private record P(String name, PlayerRole role) {}
}
