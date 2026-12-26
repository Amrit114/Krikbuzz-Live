package com.krikbuzz.backend.config;

import com.krikbuzz.backend.ai.summary.MatchSummaryService;
import com.krikbuzz.backend.cricket.ball.dto.BallRequest;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;
import com.krikbuzz.backend.cricket.ball.service.BallService;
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
import com.krikbuzz.backend.prediction.entity.Prediction;
import com.krikbuzz.backend.prediction.repository.PredictionRepository;
import com.krikbuzz.backend.user.entity.Role;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Component
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final boolean enabled;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final String demoSlug;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TeamRepository teamRepository;
    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallService ballService;
    private final MatchSummaryService summaryService;
    private final PredictionRepository predictionRepository;

    public DemoDataSeeder(
            @Value("${app.seed.enabled:true}") boolean enabled,
            @Value("${app.seed.admin-email:admin@krikbuzz.live}") String adminEmail,
            @Value("${app.seed.admin-password:Admin@12345}") String adminPassword,
            @Value("${app.seed.admin-name:Krikbuzz Admin}") String adminName,
            @Value("${app.simulator.demo-slug:demo}") String demoSlug,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            TeamRepository teamRepository,
            PlayerRepository playerRepository,
            MatchRepository matchRepository,
            InningsRepository inningsRepository,
            BallService ballService,
            MatchSummaryService summaryService,
            PredictionRepository predictionRepository) {
        this.enabled = enabled;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
        this.demoSlug = demoSlug;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.teamRepository = teamRepository;
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballService = ballService;
        this.summaryService = summaryService;
        this.predictionRepository = predictionRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) return;

        seedAdminAndSampleFans();

        Team ind = ensureTeam("India", "IND", "India");
        Team aus = ensureTeam("Australia", "AUS", "Australia");
        Team eng = ensureTeam("England", "ENG", "England");
        Team sa = ensureTeam("South Africa", "SA", "South Africa");

        List<Player> indSquad = ensureSquad(ind, List.of(
                new PlayerSeed("Rohit Sharma", PlayerRole.BATTER, "Right-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Virat Kohli", PlayerRole.BATTER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Suryakumar Yadav", PlayerRole.BATTER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Rishabh Pant", PlayerRole.WICKET_KEEPER, "Left-hand bat", "None"),
                new PlayerSeed("Hardik Pandya", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm fast-medium"),
                new PlayerSeed("Ravindra Jadeja", PlayerRole.ALL_ROUNDER, "Left-hand bat", "Slow left-arm orthodox"),
                new PlayerSeed("Axar Patel", PlayerRole.ALL_ROUNDER, "Left-hand bat", "Slow left-arm orthodox"),
                new PlayerSeed("Jasprit Bumrah", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast"),
                new PlayerSeed("Arshdeep Singh", PlayerRole.BOWLER, "Left-hand bat", "Left-arm medium-fast"),
                new PlayerSeed("Kuldeep Yadav", PlayerRole.BOWLER, "Left-hand bat", "Left-arm wrist-spin"),
                new PlayerSeed("Mohammed Siraj", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast")
        ));

        List<Player> ausSquad = ensureSquad(aus, List.of(
                new PlayerSeed("Travis Head", PlayerRole.BATTER, "Left-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Mitchell Marsh", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Steve Smith", PlayerRole.BATTER, "Right-hand bat", "Right-arm legbreak"),
                new PlayerSeed("Glenn Maxwell", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Marcus Stoinis", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Josh Inglis", PlayerRole.WICKET_KEEPER, "Right-hand bat", "None"),
                new PlayerSeed("Pat Cummins", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast"),
                new PlayerSeed("Mitchell Starc", PlayerRole.BOWLER, "Left-hand bat", "Left-arm fast"),
                new PlayerSeed("Josh Hazlewood", PlayerRole.BOWLER, "Left-hand bat", "Right-arm fast-medium"),
                new PlayerSeed("Adam Zampa", PlayerRole.BOWLER, "Right-hand bat", "Right-arm legbreak"),
                new PlayerSeed("Nathan Ellis", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast-medium")
        ));

        List<Player> engSquad = ensureSquad(eng, List.of(
                new PlayerSeed("Jos Buttler", PlayerRole.WICKET_KEEPER, "Right-hand bat", "None"),
                new PlayerSeed("Phil Salt", PlayerRole.BATTER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Harry Brook", PlayerRole.BATTER, "Right-hand bat", "Right-arm medium"),
                new PlayerSeed("Ben Stokes", PlayerRole.ALL_ROUNDER, "Left-hand bat", "Right-arm fast-medium"),
                new PlayerSeed("Liam Livingstone", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm legbreak"),
                new PlayerSeed("Sam Curran", PlayerRole.ALL_ROUNDER, "Left-hand bat", "Left-arm medium-fast"),
                new PlayerSeed("Jofra Archer", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast"),
                new PlayerSeed("Mark Wood", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast"),
                new PlayerSeed("Adil Rashid", PlayerRole.BOWLER, "Right-hand bat", "Right-arm legbreak"),
                new PlayerSeed("Reece Topley", PlayerRole.BOWLER, "Right-hand bat", "Left-arm fast-medium"),
                new PlayerSeed("Chris Jordan", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast-medium")
        ));

        List<Player> saSquad = ensureSquad(sa, List.of(
                new PlayerSeed("Quinton de Kock", PlayerRole.WICKET_KEEPER, "Left-hand bat", "None"),
                new PlayerSeed("Aiden Markram", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Heinrich Klaasen", PlayerRole.BATTER, "Right-hand bat", "Right-arm offbreak"),
                new PlayerSeed("David Miller", PlayerRole.BATTER, "Left-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Tristan Stubbs", PlayerRole.BATTER, "Right-hand bat", "Right-arm offbreak"),
                new PlayerSeed("Marco Jansen", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Left-arm fast"),
                new PlayerSeed("Kagiso Rabada", PlayerRole.BOWLER, "Left-hand bat", "Right-arm fast"),
                new PlayerSeed("Anrich Nortje", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast"),
                new PlayerSeed("Keshav Maharaj", PlayerRole.BOWLER, "Right-hand bat", "Slow left-arm orthodox"),
                new PlayerSeed("Tabraiz Shamsi", PlayerRole.BOWLER, "Right-hand bat", "Left-arm wrist-spin"),
                new PlayerSeed("Lungi Ngidi", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast-medium")
        ));

        // Seed 3 rich completed historical matches for AI Cricket Review & Match History Chat
        seedHistoricalMatch(
                "ind-aus-t20-classic", "IND vs AUS — 1st T20I Classic", MatchType.T20,
                ind, aus, indSquad, ausSquad, "Wankhede Stadium, Mumbai",
                Instant.now().minus(14, ChronoUnit.DAYS), 20, 42L, true
        );
        seedHistoricalMatch(
                "aus-ind-t20-decider", "AUS vs IND — Series Decider T20I", MatchType.T20,
                aus, ind, ausSquad, indSquad, "Melbourne Cricket Ground",
                Instant.now().minus(7, ChronoUnit.DAYS), 20, 99L, false
        );
        seedHistoricalMatch(
                "eng-sa-t20-thriller", "ENG vs SA — Super Over Thriller", MatchType.T20,
                eng, sa, engSquad, saSquad, "Lord's, London",
                Instant.now().minus(3, ChronoUnit.DAYS), 20, 77L, true
        );

        // Seed the always-live `demo` match (IND vs AUS) with 1 opening over so UI looks vibrant instantly
        if (!matchRepository.existsBySlug(demoSlug)) {
            CricketMatch demo = new CricketMatch();
            demo.setSlug(demoSlug);
            demo.setTitle("IND vs AUS — Live Demo T20");
            demo.setMatchType(MatchType.T20);
            demo.setTeam1(ind);
            demo.setTeam2(aus);
            demo.setVenue("Eden Gardens, Kolkata");
            demo.setScheduledAt(Instant.now());
            demo.setStatus(MatchStatus.LIVE);
            demo.setDemo(true);
            CricketMatch savedDemo = matchRepository.save(demo);

            MatchInnings inn1 = new MatchInnings();
            inn1.setMatch(savedDemo);
            inn1.setInningsNumber((short) 1);
            inn1.setBattingTeam(ind);
            inn1.setBowlingTeam(aus);
            inn1.setStatus(InningsStatus.IN_PROGRESS);
            MatchInnings savedInn = inningsRepository.save(inn1);

            // Seed opening 6 deliveries (1.0 over = 12/0) silently
            Player s1 = indSquad.get(0);
            Player s2 = indSquad.get(1);
            Player b1 = ausSquad.get(7);
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s1.getId(), s2.getId(), b1.getId(), (short) 1, ExtraType.NONE, (short) 0, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 4, ExtraType.NONE, (short) 0, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 0, ExtraType.NONE, (short) 0, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 6, ExtraType.NONE, (short) 0, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 0, ExtraType.WIDE, (short) 1, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 0, ExtraType.NONE, (short) 0, null, null));
            ballService.recordSeedBall(savedInn.getId(), new BallRequest(s2.getId(), s1.getId(), b1.getId(), (short) 1, ExtraType.NONE, (short) 0, null, null));

            seedDemoLeaderboard(savedDemo);
            log.info("Seeded always-live demo match '{}' (id={}) and 3 historical matches.", demoSlug, savedDemo.getId());
        }

        // Seed one upcoming scheduled fixture
        if (!matchRepository.existsBySlug("ind-eng-t20-upcoming")) {
            CricketMatch up = new CricketMatch();
            up.setSlug("ind-eng-t20-upcoming");
            up.setTitle("IND vs ENG — Upcoming T20I");
            up.setMatchType(MatchType.T20);
            up.setTeam1(ind);
            up.setTeam2(eng);
            up.setVenue("Narendra Modi Stadium, Ahmedabad");
            up.setScheduledAt(Instant.now().plus(2, ChronoUnit.DAYS));
            up.setStatus(MatchStatus.SCHEDULED);
            matchRepository.save(up);
        }
    }

    private void seedAdminAndSampleFans() {
        if (!userRepository.existsByEmail(adminEmail.toLowerCase())) {
            User admin = new User();
            admin.setDisplayName(adminName);
            admin.setEmail(adminEmail.toLowerCase());
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            admin.setEnabled(true);
            userRepository.save(admin);
        }
        ensureFan("Amrit", "amrit@krikbuzz.live", "Fan@12345");
        ensureFan("Priya", "priya@krikbuzz.live", "Fan@12345");
        ensureFan("Rohan", "rohan@krikbuzz.live", "Fan@12345");
    }

    private User ensureFan(String name, String email, String pass) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setDisplayName(name);
            u.setEmail(email);
            u.setPasswordHash(passwordEncoder.encode(pass));
            u.setRole(Role.FAN);
            u.setEnabled(true);
            return userRepository.save(u);
        });
    }

    private void seedDemoLeaderboard(CricketMatch demo) {
        if (predictionRepository.countByMatchId(demo.getId()) > 0) return;
        User amrit = userRepository.findByEmail("amrit@krikbuzz.live").orElse(null);
        User priya = userRepository.findByEmail("priya@krikbuzz.live").orElse(null);
        User rohan = userRepository.findByEmail("rohan@krikbuzz.live").orElse(null);
        Instant now = Instant.now();

        if (amrit != null) {
            Prediction p = new Prediction();
            p.setUserId(amrit.getId());
            p.setMatchId(demo.getId());
            p.setInningsNumber((short) 1);
            p.setOverNumber(1);
            p.setBucket("11+");
            p.setActualRuns(13);
            p.setPoints(10);
            p.setStatus("SCORED");
            p.setScoredAt(now);
            predictionRepository.save(p);
        }
        if (priya != null) {
            Prediction p = new Prediction();
            p.setUserId(priya.getId());
            p.setMatchId(demo.getId());
            p.setInningsNumber((short) 1);
            p.setOverNumber(1);
            p.setBucket("6-10");
            p.setActualRuns(13);
            p.setPoints(3);
            p.setStatus("SCORED");
            p.setScoredAt(now);
            predictionRepository.save(p);
        }
        if (rohan != null) {
            Prediction p = new Prediction();
            p.setUserId(rohan.getId());
            p.setMatchId(demo.getId());
            p.setInningsNumber((short) 1);
            p.setOverNumber(1);
            p.setBucket("0-5");
            p.setActualRuns(13);
            p.setPoints(0);
            p.setStatus("SCORED");
            p.setScoredAt(now);
            predictionRepository.save(p);
        }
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

    private List<Player> ensureSquad(Team team, List<PlayerSeed> seeds) {
        List<Player> existing = playerRepository.findByTeam_IdOrderByFullNameAsc(team.getId());
        if (existing.size() >= seeds.size()) return existing;
        List<Player> created = new ArrayList<>();
        for (PlayerSeed s : seeds) {
            Player p = new Player();
            p.setTeam(team);
            p.setFullName(s.name);
            p.setRole(s.role);
            p.setBattingStyle(s.bat);
            p.setBowlingStyle(s.bowl);
            created.add(playerRepository.save(p));
        }
        return created;
    }

    private void seedHistoricalMatch(
            String slug, String title, MatchType type,
            Team team1, Team team2, List<Player> squad1, List<Player> squad2,
            String venue, Instant playedAt, int overs, long seed, boolean team1Wins) {
        if (matchRepository.existsBySlug(slug)) return;

        Random rng = new Random(seed);
        CricketMatch m = new CricketMatch();
        m.setSlug(slug);
        m.setTitle(title);
        m.setMatchType(type);
        m.setTeam1(team1);
        m.setTeam2(team2);
        m.setVenue(venue);
        m.setScheduledAt(playedAt);
        m.setStatus(MatchStatus.LIVE); // temporarily LIVE for BallService validation
        CricketMatch saved = matchRepository.save(m);

        MatchInnings inn1 = new MatchInnings();
        inn1.setMatch(saved);
        inn1.setInningsNumber((short) 1);
        inn1.setBattingTeam(team1);
        inn1.setBowlingTeam(team2);
        inn1.setStatus(InningsStatus.IN_PROGRESS);
        inn1 = inningsRepository.save(inn1);

        int score1 = simulateDeterministicInnings(inn1.getId(), squad1, squad2, overs, rng, team1Wins ? 185 : 162);

        MatchInnings inn2 = new MatchInnings();
        inn2.setMatch(saved);
        inn2.setInningsNumber((short) 2);
        inn2.setBattingTeam(team2);
        inn2.setBowlingTeam(team1);
        inn2.setTargetRuns(score1 + 1);
        inn2.setStatus(InningsStatus.IN_PROGRESS);
        inn2 = inningsRepository.save(inn2);

        int score2 = simulateDeterministicInnings(inn2.getId(), squad2, squad1, overs, rng, team1Wins ? score1 - 12 : score1 + 3);

        MatchInnings finalInn1 = inningsRepository.findById(inn1.getId()).orElseThrow();
        MatchInnings finalInn2 = inningsRepository.findById(inn2.getId()).orElseThrow();
        finalInn1.setStatus(InningsStatus.COMPLETED);
        finalInn1.setSummaryGenerated(true);
        finalInn2.setStatus(InningsStatus.COMPLETED);
        finalInn2.setSummaryGenerated(true);
        inningsRepository.save(finalInn1);
        inningsRepository.save(finalInn2);

        if (score2 >= score1 + 1) {
            saved.setWinnerTeam(team2);
            saved.setResultSummary(team2.getName() + " won by " + (10 - finalInn2.getWickets()) + " wicket(s)");
        } else {
            saved.setWinnerTeam(team1);
            saved.setResultSummary(team1.getName() + " won by " + (score1 - score2) + " run(s)");
        }
        saved.setStatus(MatchStatus.COMPLETED);
        saved = matchRepository.save(saved);

        summaryService.generateInningsSummary(saved, 1);
        summaryService.generateInningsSummary(saved, 2);
        summaryService.generateMatchReview(saved);
    }

    private int simulateDeterministicInnings(
            Long inningsId, List<Player> batters, List<Player> bowlers, int maxOvers, Random rng, int targetBias) {
        int legal = 0, total = 0, wickets = 0;
        int strikerIdx = 0, nonStrikerIdx = 1, nextBatterIdx = 2;

        while (legal < maxOvers * 6 && wickets < 10) {
            int over = legal / 6;
            Player bowler = bowlers.get(Math.max(0, bowlers.size() - 5) + (over % 5));
            Player striker = batters.get(strikerIdx);
            Player nonStriker = batters.get(nonStrikerIdx);

            int roll = rng.nextInt(100);
            int aggressionBoost = total < targetBias - 20 ? 6 : (total > targetBias + 10 ? -6 : 0);
            BallRequest req;
            boolean legalBall = true;
            int batRuns = 0;
            boolean out = false;

            if (roll < 26 - aggressionBoost / 2) {
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.NONE, (short) 0, null, null);
            } else if (roll < 56) {
                batRuns = 1;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 1, ExtraType.NONE, (short) 0, null, null);
            } else if (roll < 69) {
                batRuns = 2;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 2, ExtraType.NONE, (short) 0, null, null);
            } else if (roll < 82 + aggressionBoost / 2) {
                batRuns = 4;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 4, ExtraType.NONE, (short) 0, null, null);
            } else if (roll < 89) {
                batRuns = 6;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 6, ExtraType.NONE, (short) 0, null, null);
            } else if (roll < 94) {
                out = true;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.NONE, (short) 0, WicketType.CAUGHT, striker.getId());
            } else {
                legalBall = false;
                req = new BallRequest(striker.getId(), nonStriker.getId(), bowler.getId(), (short) 0, ExtraType.WIDE, (short) 1, null, null);
            }

            var res = ballService.recordSeedBall(inningsId, req);
            total += res.totalRuns();
            if (legalBall) legal++;
            if (out) {
                wickets++;
                if (nextBatterIdx < batters.size()) {
                    strikerIdx = nextBatterIdx++;
                }
            } else if (batRuns % 2 == 1) {
                int tmp = strikerIdx;
                strikerIdx = nonStrikerIdx;
                nonStrikerIdx = tmp;
            }
            if (legalBall && legal % 6 == 0) {
                int tmp = strikerIdx;
                strikerIdx = nonStrikerIdx;
                nonStrikerIdx = tmp;
            }

            MatchInnings check = inningsRepository.findById(inningsId).orElseThrow();
            if (check.getStatus() == InningsStatus.COMPLETED) break;
        }
        return total;
    }

    private record PlayerSeed(String name, PlayerRole role, String bat, String bowl) {}
}
