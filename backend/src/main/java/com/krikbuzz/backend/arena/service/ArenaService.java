package com.krikbuzz.backend.arena.service;

import com.krikbuzz.backend.arena.entity.*;
import com.krikbuzz.backend.arena.repository.*;
import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.repository.BallRepository;
import com.krikbuzz.backend.cricket.match.entity.CricketMatch;
import com.krikbuzz.backend.cricket.match.entity.MatchStatus;
import com.krikbuzz.backend.cricket.match.repository.MatchRepository;
import com.krikbuzz.backend.cricket.match.service.MatchResolver;
import com.krikbuzz.backend.scoring.service.ScoringService;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ArenaService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RNG = new SecureRandom();

    private final HandCricketRoomRepository roomRepo;
    private final HandCricketTurnRepository turnRepo;
    private final QuizQuestionRepository questionRepo;
    private final QuizMatchRepository quizMatchRepo;
    private final QuizAnswerRepository quizAnswerRepo;
    private final BallPredictionRepository ballPredRepo;
    private final MatchRepository matchRepo;
    private final MatchResolver matchResolver;
    private final BallRepository ballRepo;
    private final ScoringService scoringService;
    private final UserRepository userRepo;

    public ArenaService(
            HandCricketRoomRepository roomRepo,
            HandCricketTurnRepository turnRepo,
            QuizQuestionRepository questionRepo,
            QuizMatchRepository quizMatchRepo,
            QuizAnswerRepository quizAnswerRepo,
            BallPredictionRepository ballPredRepo,
            MatchRepository matchRepo,
            MatchResolver matchResolver,
            BallRepository ballRepo,
            ScoringService scoringService,
            UserRepository userRepo) {
        this.roomRepo = roomRepo;
        this.turnRepo = turnRepo;
        this.questionRepo = questionRepo;
        this.quizMatchRepo = quizMatchRepo;
        this.quizAnswerRepo = quizAnswerRepo;
        this.ballPredRepo = ballPredRepo;
        this.matchRepo = matchRepo;
        this.matchResolver = matchResolver;
        this.ballRepo = ballRepo;
        this.scoringService = scoringService;
        this.userRepo = userRepo;
    }

    // ---------- Hand Cricket (Server-Authoritative, Hidden Simultaneous Picks) ----------

    @Transactional
    public Map<String, Object> createRoom(Long userId, boolean isPrivate, int maxWickets) {
        int wk = Math.max(1, Math.min(5, maxWickets));
        HandCricketRoom room = new HandCricketRoom();
        room.setRoomCode(generateRoomCode());
        room.setPrivate(isPrivate);
        room.setHostUserId(userId);
        room.setMaxWickets((short) wk);
        room.setStatus("WAITING");
        room.setLastEventText("Room created. Waiting for an opponent to join.");
        return serializeRoom(roomRepo.save(room), userId);
    }

    @Transactional
    public Map<String, Object> quickMatch(Long userId) {
        List<HandCricketRoom> open = roomRepo.findTop20ByIsPrivateFalseAndStatusOrderByCreatedAtDesc("WAITING");
        for (HandCricketRoom r : open) {
            if (!r.getHostUserId().equals(userId)) {
                return joinRoom(userId, r.getRoomCode());
            }
        }
        return createRoom(userId, false, 2);
    }

    @Transactional
    public Map<String, Object> joinRoom(Long userId, String roomCode) {
        HandCricketRoom room = roomRepo.findByRoomCodeForUpdate(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));

        if (room.getHostUserId().equals(userId) || userId.equals(room.getGuestUserId())) {
            return serializeRoom(room, userId);
        }
        if (!"WAITING".equals(room.getStatus()) || room.getGuestUserId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room is already full or started");
        }
        room.setGuestUserId(userId);
        room.setStatus("TOSS_CHOOSE");
        room.setLastEventText("Opponent joined! Host chooses to BAT or BOWL first.");
        return serializeRoom(roomRepo.save(room), userId);
    }

    @Transactional
    public Map<String, Object> chooseInningsRole(Long userId, String roomCode, String choice) {
        HandCricketRoom room = requireParticipantForUpdate(userId, roomCode);
        if (!"TOSS_CHOOSE".equals(room.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room is not awaiting innings selection");
        }
        if (!room.getHostUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the host chooses BAT or BOWL first");
        }
        String norm = choice == null ? "" : choice.trim().toUpperCase(Locale.ROOT);
        if ("BAT".equals(norm)) {
            room.setInnings1BatterId(room.getHostUserId());
        } else if ("BOWL".equals(norm)) {
            room.setInnings1BatterId(room.getGuestUserId());
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choice must be BAT or BOWL");
        }
        room.setStatus("INNINGS_1");
        room.setLastEventText("Innings 1 started! Both players pick a number from 1 to 6.");
        return serializeRoom(roomRepo.save(room), userId);
    }

    @Transactional
    public Map<String, Object> playTurn(Long userId, String roomCode, int number) {
        if (number < 1 || number > 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a number between 1 and 6");
        }
        HandCricketRoom room = requireParticipantForUpdate(userId, roomCode);
        if (!"INNINGS_1".equals(room.getStatus()) && !"INNINGS_2".equals(room.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Match is not active (" + room.getStatus() + ")");
        }

        boolean isInn1 = "INNINGS_1".equals(room.getStatus());
        Long batterId = isInn1
                ? room.getInnings1BatterId()
                : (room.getInnings1BatterId().equals(room.getHostUserId()) ? room.getGuestUserId() : room.getHostUserId());
        Long bowlerId = batterId.equals(room.getHostUserId()) ? room.getGuestUserId() : room.getHostUserId();

        if (userId.equals(batterId)) {
            if (room.getPendingBatChoice() != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You already locked your pick for this turn");
            }
            room.setPendingBatChoice((short) number);
        } else {
            if (room.getPendingBowlChoice() != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You already locked your pick for this turn");
            }
            room.setPendingBowlChoice((short) number);
        }

        // Wait until BOTH players submit (never reveal opponent choice prematurely!)
        if (room.getPendingBatChoice() == null || room.getPendingBowlChoice() == null) {
            room.setLastEventText("One player has locked their pick. Waiting for opponent…");
            return serializeRoom(roomRepo.save(room), userId);
        }

        short batPick = room.getPendingBatChoice();
        short bowlPick = room.getPendingBowlChoice();
        boolean isOut = (batPick == bowlPick);
        short runs = isOut ? (short) 0 : batPick;

        short innNum = isInn1 ? (short) 1 : (short) 2;
        int nextTurn = (int) turnRepo.countByRoomIdAndInningsNumber(room.getId(), innNum) + 1;

        HandCricketTurn turn = new HandCricketTurn();
        turn.setRoomId(room.getId());
        turn.setInningsNumber(innNum);
        turn.setTurnNumber(nextTurn);
        turn.setBatterUserId(batterId);
        turn.setBowlerUserId(bowlerId);
        turn.setBatterChoice(batPick);
        turn.setBowlerChoice(bowlPick);
        turn.setOut(isOut);
        turn.setRunsScored(runs);
        turnRepo.save(turn);

        room.setPendingBatChoice(null);
        room.setPendingBowlChoice(null);

        if (isInn1) {
            room.setInnings1Runs(room.getInnings1Runs() + runs);
            if (isOut) room.setInnings1Wickets((short) (room.getInnings1Wickets() + 1));

            if (room.getInnings1Wickets() >= room.getMaxWickets()) {
                room.setStatus("INNINGS_2");
                int target = room.getInnings1Runs() + 1;
                room.setLastEventText("OUT (" + batPick + " vs " + bowlPick + ")! Innings 1 finished at "
                        + room.getInnings1Runs() + ". Target is " + target + ".");
            } else {
                room.setLastEventText(isOut
                        ? "OUT! Both picked " + batPick + ". Wickets: " + room.getInnings1Wickets() + "/" + room.getMaxWickets()
                        : "Batter picked " + batPick + ", Bowler picked " + bowlPick + " → +" + runs + " runs!");
            }
        } else {
            room.setInnings2Runs(room.getInnings2Runs() + runs);
            if (isOut) room.setInnings2Wickets((short) (room.getInnings2Wickets() + 1));

            int target = room.getInnings1Runs() + 1;
            if (room.getInnings2Runs() >= target) {
                room.setStatus("COMPLETED");
                room.setWinnerUserId(batterId);
                room.setLastEventText("Target chased (" + room.getInnings2Runs() + "/" + room.getInnings2Wickets() + ")! Chasing player wins!");
            } else if (room.getInnings2Wickets() >= room.getMaxWickets()) {
                room.setStatus("COMPLETED");
                if (room.getInnings2Runs() < room.getInnings1Runs()) {
                    room.setWinnerUserId(bowlerId);
                    room.setLastEventText("All out at " + room.getInnings2Runs() + "! Defending player wins by "
                            + (room.getInnings1Runs() - room.getInnings2Runs()) + " runs!");
                } else {
                    room.setWinnerUserId(null);
                    room.setLastEventText("Match tied at " + room.getInnings1Runs() + " each!");
                }
            } else {
                room.setLastEventText(isOut
                        ? "OUT! Both picked " + batPick + ". Need " + (target - room.getInnings2Runs()) + " more."
                        : "Batter " + batPick + " vs Bowler " + bowlPick + " → +" + runs + " runs! Need " + (target - room.getInnings2Runs()) + ".");
            }
        }

        return serializeRoom(roomRepo.save(room), userId);
    }

    @Transactional
    public Map<String, Object> rematch(Long userId, String roomCode) {
        HandCricketRoom old = requireParticipantForUpdate(userId, roomCode);
        if (!"COMPLETED".equals(old.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Current game must finish before rematch");
        }
        HandCricketRoom next = new HandCricketRoom();
        next.setRoomCode(generateRoomCode());
        next.setPrivate(old.isPrivate());
        next.setHostUserId(old.getHostUserId());
        next.setGuestUserId(old.getGuestUserId());
        next.setMaxWickets(old.getMaxWickets());
        next.setStatus("TOSS_CHOOSE");
        next.setLastEventText("Rematch ready! Host chooses BAT or BOWL first.");
        return serializeRoom(roomRepo.save(next), userId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRoom(Long userId, String roomCode) {
        HandCricketRoom room = roomRepo.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
        if (room.isPrivate() && !room.getHostUserId().equals(userId) && !userId.equals(room.getGuestUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Private room access denied");
        }
        return serializeRoom(room, userId);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listOpenRooms(Long userId) {
        return roomRepo.findTop20ByIsPrivateFalseAndStatusOrderByCreatedAtDesc("WAITING").stream()
                .map(r -> serializeRoom(r, userId))
                .toList();
    }

    // ---------- Quiz Battle (Verified MCC / Laws Bank, Server-Graded) ----------

    @Transactional
    public Map<String, Object> startQuiz(Long userId, String rawDiff) {
        String diff = (rawDiff == null || rawDiff.isBlank()) ? "EASY" : rawDiff.trim().toUpperCase(Locale.ROOT);
        List<QuizQuestion> pool = questionRepo.findByDifficulty(diff);
        if (pool.size() < 5) {
            pool = new ArrayList<>(questionRepo.findAll());
        } else {
            pool = new ArrayList<>(pool);
        }
        Collections.shuffle(pool, RNG);
        List<QuizQuestion> picked = pool.stream().limit(5).toList();

        QuizMatch qm = new QuizMatch();
        qm.setUserId(userId);
        qm.setDifficulty(diff);
        qm.setTotalQuestions((short) picked.size());
        qm.setStatus("IN_PROGRESS");
        QuizMatch saved = quizMatchRepo.save(qm);

        // NEVER leak correctOption to the client before answering!
        List<Map<String, Object>> questions = picked.stream().map(q -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", q.getId());
            m.put("question", q.getQuestion());
            m.put("options", Map.of("A", q.getOptionA(), "B", q.getOptionB(), "C", q.getOptionC(), "D", q.getOptionD()));
            m.put("difficulty", q.getDifficulty());
            m.put("category", q.getCategory());
            m.put("sourceNote", q.getSourceNote());
            return m;
        }).toList();

        return Map.of(
                "quizMatchId", saved.getId(),
                "difficulty", saved.getDifficulty(),
                "totalQuestions", picked.size(),
                "questions", questions
        );
    }

    @Transactional
    public Map<String, Object> submitQuizAnswer(Long userId, Long quizMatchId, Long questionId, String selectedOption) {
        QuizMatch qm = quizMatchRepo.findById(quizMatchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz match not found"));
        if (!qm.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your quiz session");
        }
        if (quizAnswerRepo.existsByQuizMatchIdAndQuestionId(quizMatchId, questionId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Question already answered");
        }
        QuizQuestion q = questionRepo.findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));

        String pick = selectedOption == null ? "" : selectedOption.trim().toUpperCase(Locale.ROOT);
        if (!List.of("A", "B", "C", "D").contains(pick)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Option must be A, B, C, or D");
        }

        boolean correct = q.getCorrectOption().equals(pick);
        int pts = correct ? ("HARD".equals(q.getDifficulty()) ? 20 : "MEDIUM".equals(q.getDifficulty()) ? 15 : 10) : 0;

        QuizAnswer ans = new QuizAnswer();
        ans.setQuizMatchId(quizMatchId);
        ans.setQuestionId(questionId);
        ans.setSelectedOption(pick);
        ans.setCorrect(correct);
        quizAnswerRepo.save(ans);

        if (correct) {
            qm.setCorrectCount((short) (qm.getCorrectCount() + 1));
            qm.setScorePoints(qm.getScorePoints() + pts);
        }
        int answeredCount = quizAnswerRepo.findByQuizMatchId(quizMatchId).size();
        if (answeredCount >= qm.getTotalQuestions()) {
            qm.setStatus("COMPLETED");
            qm.setCompletedAt(Instant.now());
        }
        quizMatchRepo.save(qm);

        return Map.of(
                "correct", correct,
                "correctOption", q.getCorrectOption(),
                "sourceNote", q.getSourceNote(),
                "pointsEarned", pts,
                "totalScore", qm.getScorePoints(),
                "correctCount", qm.getCorrectCount(),
                "status", qm.getStatus()
        );
    }

    // ---------- Predict the Next Ball (Entertainment Mini-Game) ----------

    @Transactional
    public BallPrediction submitNextBallPrediction(Long userId, String matchKey, String rawOutcome) {
        CricketMatch match = matchResolver.resolve(matchKey);
        if (match.getStatus() != MatchStatus.LIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Match must be LIVE to predict the next ball");
        }
        String outcome = rawOutcome == null ? "" : rawOutcome.trim().toUpperCase(Locale.ROOT);
        if (!List.of("DOT", "ONE", "TWO_THREE", "FOUR", "SIX", "WICKET", "EXTRA").contains(outcome)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid outcome choice");
        }
        long targetSeq = ballRepo.findMaxSequenceNo(match.getId()) + 1;
        if (ballPredRepo.existsByUserIdAndMatchIdAndTargetSeq(userId, match.getId(), targetSeq)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already predicted delivery seq #" + targetSeq);
        }
        BallPrediction bp = new BallPrediction();
        bp.setUserId(userId);
        bp.setMatchId(match.getId());
        bp.setTargetSeq(targetSeq);
        bp.setPredictedOutcome(outcome);
        bp.setStatus("PENDING");
        return ballPredRepo.save(bp);
    }

    @Transactional
    public void evaluateBallPredictions(Long matchId, long seqNo, int batterRuns, ExtraType extraType, boolean wicket) {
        List<BallPrediction> pending = ballPredRepo.findByMatchIdAndTargetSeqAndStatus(matchId, seqNo, "PENDING");
        if (pending.isEmpty()) return;

        String actual = classifyBallOutcome(batterRuns, extraType, wicket);
        for (BallPrediction bp : pending) {
            boolean hit = actual.equals(bp.getPredictedOutcome());
            bp.setActualOutcome(actual);
            bp.setCorrect(hit);
            bp.setPointsAwarded(hit ? pointsForBallOutcome(actual) : 0);
            bp.setStatus("SCORED");
            ballPredRepo.save(bp);
        }
    }

    public static String classifyBallOutcome(int batterRuns, ExtraType extraType, boolean wicket) {
        if (wicket) return "WICKET";
        if (extraType != null && extraType != ExtraType.NONE) return "EXTRA";
        if (batterRuns == 0) return "DOT";
        if (batterRuns == 1) return "ONE";
        if (batterRuns == 2 || batterRuns == 3) return "TWO_THREE";
        if (batterRuns == 4) return "FOUR";
        if (batterRuns == 6) return "SIX";
        return "DOT";
    }

    public static int pointsForBallOutcome(String outcome) {
        return switch (outcome) {
            case "WICKET", "SIX" -> 25;
            case "FOUR", "EXTRA" -> 15;
            case "TWO_THREE" -> 12;
            default -> 8;
        };
    }

    @Transactional(readOnly = true)
    public List<BallPrediction> myNextBallPredictions(Long userId) {
        return ballPredRepo.findTop30ByUserIdOrderByCreatedAtDesc(userId);
    }

    // ---------- Cricket Challenge (Derived from Stored Completed Matches!) ----------

    @Transactional(readOnly = true)
    public Map<String, Object> getChallenge() {
        List<CricketMatch> completed = matchRepo.findByStatusOrderByCreatedAtDesc(MatchStatus.COMPLETED)
                .stream().filter(m -> m.getWinnerTeam() != null).toList();
        if (completed.isEmpty()) {
            return Map.of("available", false, "message", "No completed matches in archive yet.");
        }
        CricketMatch picked = completed.get(RNG.nextInt(completed.size()));
        var sc = scoringService.buildScorecard(picked);
        String i1 = sc.innings().isEmpty() ? "N/A"
                : sc.innings().get(0).battingTeamShort() + " " + sc.innings().get(0).totalRuns() + "/" + sc.innings().get(0).wickets();
        return Map.of(
                "available", true,
                "matchId", picked.getId(),
                "prompt", "Which team won '" + picked.getTitle() + "' at " + picked.getVenue() + " (1st inn: " + i1 + ")?",
                "options", List.of(picked.getTeam1().getShortName(), picked.getTeam2().getShortName()),
                "provenance", picked.getProvenance()
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> checkChallenge(Long matchId, String answerShort) {
        CricketMatch m = matchRepo.findById(matchId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Match not found"));
        if (m.getWinnerTeam() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Match has no recorded winner");
        }
        boolean correct = m.getWinnerTeam().getShortName().equalsIgnoreCase(answerShort.trim());
        return Map.of(
                "correct", correct,
                "winner", m.getWinnerTeam().getShortName(),
                "resultSummary", m.getResultSummary() != null ? m.getResultSummary() : m.getWinnerTeam().getName() + " won",
                "provenance", m.getProvenance()
        );
    }

    // ---------- Arena Leaderboard & User History ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> arenaLeaderboard() {
        Map<Long, int[]> agg = new HashMap<>(); // [handWins, quizPts, ballPts]
        for (HandCricketRoom r : roomRepo.findByStatus("COMPLETED")) {
            if (r.getWinnerUserId() != null) {
                agg.computeIfAbsent(r.getWinnerUserId(), k -> new int[3])[0]++;
            }
        }
        for (QuizMatch q : quizMatchRepo.findByStatus("COMPLETED")) {
            agg.computeIfAbsent(q.getUserId(), k -> new int[3])[1] += q.getScorePoints();
        }
        for (BallPrediction bp : ballPredRepo.findByStatus("SCORED")) {
            agg.computeIfAbsent(bp.getUserId(), k -> new int[3])[2] += (bp.getPointsAwarded() == null ? 0 : bp.getPointsAwarded());
        }
        if (agg.isEmpty()) return List.of();

        Map<Long, String> names = userRepo.findAllById(agg.keySet()).stream()
                .collect(Collectors.toMap(User::getId, User::getDisplayName));

        List<Map<String, Object>> rows = new ArrayList<>();
        agg.forEach((uid, v) -> {
            int total = v[0] * 25 + v[1] + v[2];
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("userId", uid);
            row.put("displayName", names.getOrDefault(uid, "Player #" + uid));
            row.put("handCricketWins", v[0]);
            row.put("quizPoints", v[1]);
            row.put("nextBallPoints", v[2]);
            row.put("totalPoints", total);
            rows.add(row);
        });
        rows.sort((a, b) -> Integer.compare((Integer) b.get("totalPoints"), (Integer) a.get("totalPoints")));
        int rank = 1;
        for (Map<String, Object> r : rows) r.put("rank", rank++);
        return rows;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> userArenaHistory(Long userId) {
        return Map.of(
                "handCricket", roomRepo.findTop20ByHostUserIdOrGuestUserIdOrderByUpdatedAtDesc(userId, userId)
                        .stream().map(r -> serializeRoom(r, userId)).toList(),
                "quizzes", quizMatchRepo.findTop20ByUserIdOrderByCreatedAtDesc(userId),
                "nextBall", ballPredRepo.findTop30ByUserIdOrderByCreatedAtDesc(userId)
        );
    }

    // ---------- Helpers ----------

    private HandCricketRoom requireParticipantForUpdate(Long userId, String roomCode) {
        HandCricketRoom room = roomRepo.findByRoomCodeForUpdate(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
        if (!room.getHostUserId().equals(userId) && !userId.equals(room.getGuestUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a player in this room");
        }
        return room;
    }

    private Map<String, Object> serializeRoom(HandCricketRoom r, Long viewerId) {
        boolean isInn1 = "INNINGS_1".equals(r.getStatus());
        Long currentBatterId = null;
        if (r.getInnings1BatterId() != null && r.getGuestUserId() != null) {
            currentBatterId = isInn1
                    ? r.getInnings1BatterId()
                    : (r.getInnings1BatterId().equals(r.getHostUserId()) ? r.getGuestUserId() : r.getHostUserId());
        }
        boolean viewerIsBatter = viewerId != null && viewerId.equals(currentBatterId);
        boolean myPickLocked = viewerIsBatter ? r.getPendingBatChoice() != null : r.getPendingBowlChoice() != null;
        boolean opponentPickLocked = viewerIsBatter ? r.getPendingBowlChoice() != null : r.getPendingBatChoice() != null;

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("roomCode", r.getRoomCode());
        map.put("isPrivate", r.isPrivate());
        map.put("hostUserId", r.getHostUserId());
        map.put("guestUserId", r.getGuestUserId());
        map.put("status", r.getStatus());
        map.put("maxWickets", r.getMaxWickets());
        map.put("innings1BatterId", r.getInnings1BatterId());
        map.put("currentBatterId", currentBatterId);
        map.put("innings1Runs", r.getInnings1Runs());
        map.put("innings1Wickets", r.getInnings1Wickets());
        map.put("innings2Runs", r.getInnings2Runs());
        map.put("innings2Wickets", r.getInnings2Wickets());
        map.put("myPickLocked", myPickLocked);
        map.put("opponentPickLocked", opponentPickLocked);
        map.put("lastEventText", r.getLastEventText());
        map.put("winnerUserId", r.getWinnerUserId());
        map.put("turns", turnRepo.findByRoomIdOrderByInningsNumberAscTurnNumberAsc(r.getId()));
        // NOTE: pendingBatChoice and pendingBowlChoice are intentionally NEVER serialized before resolution!
        return map;
    }

    private String generateRoomCode() {
        StringBuilder sb = new StringBuilder(6);
        for (int i = 0; i < 6; i++) sb.append(CODE_CHARS.charAt(RNG.nextInt(CODE_CHARS.length())));
        return sb.toString();
    }
}
