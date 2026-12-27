import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  CheckCircle2,
  Gamepad2,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { arenaApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import PageHeader from '../components/ui/PageHeader';
import ErrorState from '../components/ui/ErrorState';

const BALL_OPTIONS = [
  { id: 'DOT', label: 'Dot (0)', pts: 8 },
  { id: 'ONE', label: 'Single (1)', pts: 8 },
  { id: 'TWO_THREE', label: '2 or 3', pts: 12 },
  { id: 'FOUR', label: 'Four (4)', pts: 15 },
  { id: 'SIX', label: 'Six (6)', pts: 25 },
  { id: 'WICKET', label: 'Wicket', pts: 25 },
  { id: 'EXTRA', label: 'Extra', pts: 15 },
];

export default function ArenaPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState('hand');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Hand Cricket state
  const [openRooms, setOpenRooms] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [room, setRoom] = useState(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const [revealCountdown, setRevealCountdown] = useState(0);
  const setTakingQuiz = useUiStore((s) => s.setTakingQuiz);

  // Quiz Battle state
  const [difficulty, setDifficulty] = useState('EASY');
  const [quizSession, setQuizSession] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState(null);
  const [quizTotalPts, setQuizTotalPts] = useState(0);
  const [quizSeconds, setQuizSeconds] = useState(20);

  // Next Ball Prediction state
  const [myNextBalls, setMyNextBalls] = useState([]);

  // Cricket Challenge state
  const [challenge, setChallenge] = useState(null);
  const [challengeResult, setChallengeResult] = useState(null);

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState([]);

  const loadLobby = async () => {
    try {
      const lb = await arenaApi.leaderboard();
      setLeaderboard(lb);
      if (user) {
        const [rooms, nb] = await Promise.all([
          arenaApi.openRooms().catch(() => []),
          arenaApi.myNextBall().catch(() => []),
        ]);
        setOpenRooms(rooms);
        setMyNextBalls(nb);
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load arena.');
    }
  };

  useEffect(() => {
    loadLobby();
    arenaApi.challenge().then(setChallenge).catch(() => {});
  }, [user]);

  // Sync focus mode while a quiz is active so match moments downgrade to small toasts
  useEffect(() => {
    const active = Boolean(quizSession && qIndex < quizSession.questions.length);
    setTakingQuiz(active);
    return () => setTakingQuiz(false);
  }, [quizSession, qIndex, setTakingQuiz]);

  // 3-2-1 Hand Cricket reveal countdown when a turn resolves
  useEffect(() => {
    if (revealCountdown <= 0) return;
    const t = setTimeout(() => setRevealCountdown((n) => Math.max(0, n - 1)), 350);
    return () => clearTimeout(t);
  }, [revealCountdown]);

  // Poll active Hand Cricket room every 2s so opponent actions reflect promptly
  useEffect(() => {
    if (!room?.roomCode || !user || room.status === 'COMPLETED') return;
    const id = setInterval(() => {
      arenaApi.getRoom(room.roomCode).then((next) => {
        if (room.myPickLocked && !next.myPickLocked && next.lastEventText !== room.lastEventText) {
          setRevealCountdown(3);
        }
        setRoom(next);
      }).catch(() => {});
    }, 2000);
    return () => clearInterval(id);
  }, [room?.roomCode, room?.status, room?.myPickLocked, room?.lastEventText, user]);

  // Quiz countdown timer
  useEffect(() => {
    if (!quizSession || quizFeedback || qIndex >= quizSession.questions.length) return;
    if (quizSeconds <= 0) return;
    const t = setTimeout(() => setQuizSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [quizSession, quizFeedback, quizSeconds, qIndex]);

  const handleRoomAction = async (fn) => {
    setError('');
    setNotice('');
    try {
      const r = await fn();
      setRoom(r);
      await loadLobby();
    } catch (err) {
      setError(err.friendlyMessage || 'Action failed.');
    }
  };

  const startQuiz = async () => {
    setError('');
    try {
      const s = await arenaApi.startQuiz(difficulty);
      setQuizSession(s);
      setQIndex(0);
      setQuizFeedback(null);
      setQuizTotalPts(0);
      setQuizSeconds(20);
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const answerQuiz = async (opt) => {
    if (!quizSession || quizFeedback) return;
    const q = quizSession.questions[qIndex];
    try {
      const res = await arenaApi.answerQuiz(quizSession.quizMatchId, {
        questionId: q.id,
        selectedOption: opt,
      });
      setQuizFeedback(res);
      setQuizTotalPts(res.totalScore);
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const predictNextBall = async (outcome) => {
    setError('');
    setNotice('');
    try {
      const saved = await arenaApi.predictNextBall('demo', outcome);
      setNotice(`Predicted ${saved.predictedOutcome} for delivery seq #${saved.targetSeq}!`);
      await loadLobby();
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const checkChallenge = async (answer) => {
    if (!challenge?.matchId) return;
    try {
      const res = await arenaApi.checkChallenge(challenge.matchId, answer);
      setChallengeResult(res);
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const myRoleInRoom = room && user
    ? (Number(room.currentBatterId) === Number(user.id) ? 'BATTER' : 'BOWLER')
    : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Compete · Entertainment Only (No Gambling)"
        title="Krikbuzz Cricket Arena"
        description="Server-authoritative multiplayer cricket games, verified MCC rules quiz, live next-ball calls, and archive challenges."
        actions={
          <button
            onClick={loadLobby}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
      />

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B6F23A]/35 bg-[#B6F23A]/8 p-4">
          <p className="text-xs font-medium text-[#F5F7FA]">
            Sign in to create rooms, play Hand Cricket, battle the Quiz, and earn Arena leaderboard points.
          </p>
          <Link to="/login" className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12]">
            Sign in
          </Link>
        </div>
      )}

      {error && <ErrorState message={error} />}
      {notice && (
        <div className="rounded-lg border border-[#35D0A0]/40 bg-[#35D0A0]/10 px-4 py-2.5 text-xs font-semibold text-[#35D0A0]">
          {notice}
        </div>
      )}

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'hand', label: 'Hand Cricket', icon: Gamepad2 },
          { id: 'quiz', label: 'Quiz Battle', icon: Brain },
          { id: 'nextball', label: 'Predict Next Ball', icon: Zap },
          { id: 'challenge', label: 'Cricket Challenge', icon: Sparkles },
          { id: 'board', label: 'Arena Leaderboard', icon: Trophy },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-[#B6F23A] text-[#080B12]'
                : 'border border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA]'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* GAME 1: HAND CRICKET MULTIPLAYER */}
      {tab === 'hand' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#F5F7FA]">Game Lobby</h2>
              <button
                disabled={!user}
                onClick={() => handleRoomAction(() => arenaApi.quickMatch())}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#B6F23A] py-2.5 text-xs font-bold text-[#080B12] disabled:opacity-45"
              >
                <Play className="h-3.5 w-3.5" /> Quick Match
              </button>

              <div className="flex items-center justify-between text-xs text-[#98A3B3]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="accent-[#B6F23A]"
                  />
                  Private Room
                </label>
                <button
                  disabled={!user}
                  onClick={() => handleRoomAction(() => arenaApi.createRoom({ isPrivate, maxWickets: 2 }))}
                  className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-1.5 font-semibold text-[#F5F7FA] hover:border-[#35D0A0]/50 disabled:opacity-45"
                >
                  Create Room
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim()) handleRoomAction(() => arenaApi.joinRoom(joinCode.trim()));
                }}
                className="flex gap-2 border-t border-[#1B2534] pt-3"
              >
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Room code"
                  maxLength={12}
                  className="min-w-0 flex-1 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 font-mono-num text-xs text-[#F5F7FA]"
                />
                <button
                  type="submit"
                  disabled={!user || !joinCode.trim()}
                  className="rounded-lg bg-[#35D0A0] px-3 py-2 text-xs font-bold text-[#080B12] disabled:opacity-45"
                >
                  Join
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#687386]">
                Open Public Rooms ({openRooms.length})
              </h3>
              {openRooms.length === 0 ? (
                <p className="text-xs text-[#687386]">No open rooms right now. Create one or hit Quick Match.</p>
              ) : (
                openRooms.map((r) => (
                  <div key={r.roomCode} className="flex items-center justify-between rounded-lg bg-[#101722] px-3 py-2 text-xs">
                    <span className="font-mono-num font-bold text-[#F5F7FA]">{r.roomCode}</span>
                    <button
                      disabled={!user}
                      onClick={() => handleRoomAction(() => arenaApi.joinRoom(r.roomCode))}
                      className="text-[11px] font-semibold text-[#B6F23A] hover:underline"
                    >
                      Join →
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            {!room ? (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[#223044] bg-[#101722] p-8 text-center space-y-2">
                <Gamepad2 className="h-9 w-9 text-[#35D0A0]" />
                <h3 className="text-sm font-bold text-[#F5F7FA]">Hand Cricket Multiplayer</h3>
                <p className="max-w-md text-xs text-[#98A3B3]">
                  Both players secretly pick 1–6. If the numbers match, it&apos;s OUT. Otherwise, the batter adds their number. Server hides picks until both submit.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1B2534] pb-3">
                  <div>
                    <span className="font-mono-num text-xs font-bold text-[#35D0A0]">Room {room.roomCode}</span>
                    <div className="text-sm font-bold text-[#F5F7FA]">Status: {room.status}</div>
                  </div>
                  <div className="font-mono-num text-xs text-[#98A3B3]">
                    Inn 1: <strong className="text-[#F5F7FA]">{room.innings1Runs}/{room.innings1Wickets}</strong> · Inn 2:{' '}
                    <strong className="text-[#B6F23A]">{room.innings2Runs}/{room.innings2Wickets}</strong>
                  </div>
                </div>

                <div
                  key={`${room.innings1Runs}-${room.innings1Wickets}-${room.innings2Runs}-${room.innings2Wickets}-${room.lastEventText}`}
                  className="animate-reveal-flip rounded-lg border border-[#23334B] bg-[#101722] px-4 py-3.5 text-center"
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#45B8E8]">
                    {revealCountdown > 0
                      ? 'Revealing Turn…'
                      : room.status === 'COMPLETED'
                      ? 'Final Result'
                      : room.status === 'TOSS_CHOOSE'
                      ? 'Toss Decision'
                      : room.myPickLocked
                      ? 'Pick Locked — Waiting for Opponent'
                      : 'Latest Reveal / Turn Update'}
                  </div>
                  <div className="mt-1 font-display text-sm font-bold text-[#F5F7FA]">
                    {revealCountdown > 0 ? (
                      <span className="font-mono-num text-2xl font-extrabold text-[#F6C453]">
                        {revealCountdown}…
                      </span>
                    ) : (
                      room.lastEventText
                    )}
                  </div>
                </div>

                {room.status === 'TOSS_CHOOSE' && Number(room.hostUserId) === Number(user?.id) && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleRoomAction(() => arenaApi.chooseRole(room.roomCode, 'BAT'))}
                      className="flex-1 rounded-lg bg-[#B6F23A] py-2.5 text-xs font-bold text-[#080B12]"
                    >
                      Bat First
                    </button>
                    <button
                      onClick={() => handleRoomAction(() => arenaApi.chooseRole(room.roomCode, 'BOWL'))}
                      className="flex-1 rounded-lg bg-[#35D0A0] py-2.5 text-xs font-bold text-[#080B12]"
                    >
                      Bowl First
                    </button>
                  </div>
                )}

                {(room.status === 'INNINGS_1' || room.status === 'INNINGS_2') && (
                  <div className="space-y-3">
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                        room.myPickLocked
                          ? 'border-[#FFB84D]/45 bg-[#FFB84D]/10 text-[#FFB84D]'
                          : 'border-[#B6F23A]/45 bg-[#B6F23A]/10 text-[#B6F23A]'
                      }`}
                    >
                      <span>
                        Your role: <strong>{myRoleInRoom}</strong>
                      </span>
                      <span>
                        {room.myPickLocked ? 'Locked — waiting for opponent' : 'Your turn — pick 1 to 6'}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {[1, 2, 3, 4, 5, 6].map((num) => (
                        <button
                          key={num}
                          disabled={room.myPickLocked}
                          onClick={() => handleRoomAction(() => arenaApi.playTurn(room.roomCode, num))}
                          className="rounded-xl border border-[#223044] bg-[#101722] py-4 font-mono-num text-xl font-extrabold text-[#F5F7FA] hover:border-[#B6F23A] hover:text-[#B6F23A] disabled:opacity-40 transition"
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {room.status === 'COMPLETED' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/10 p-4">
                    <span className="text-sm font-bold text-[#F5C451]">
                      {room.winnerUserId == null
                        ? 'Match Tied!'
                        : Number(room.winnerUserId) === Number(user?.id)
                        ? 'You Won! (+25 Arena pts)'
                        : 'Opponent Won!'}
                    </span>
                    <button
                      onClick={() => handleRoomAction(() => arenaApi.rematch(room.roomCode))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Rematch
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* GAME 2: QUIZ BATTLE */}
      {tab === 'quiz' && (
        <div className="mx-auto max-w-2xl rounded-xl border border-[#223044] bg-[#151E2B] p-6 space-y-5">
          {!quizSession ? (
            <div className="space-y-4 text-center">
              <Brain className="mx-auto h-10 w-10 text-[#B6F23A]" />
              <h2 className="font-display text-xl font-bold text-[#F5F7FA]">Cricket Rules &amp; Laws Quiz</h2>
              <p className="text-xs text-[#98A3B3]">
                5 verified questions sourced from MCC Laws of Cricket and ICC Playing Conditions. Graded strictly server-side.
              </p>
              <div className="flex justify-center gap-2">
                {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold ${
                      difficulty === d ? 'bg-[#B6F23A] text-[#080B12]' : 'border border-[#223044] bg-[#101722] text-[#98A3B3]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                disabled={!user}
                onClick={startQuiz}
                className="rounded-lg bg-[#35D0A0] px-6 py-2.5 text-sm font-bold text-[#080B12] disabled:opacity-45"
              >
                Start Quiz
              </button>
            </div>
          ) : qIndex >= quizSession.questions.length ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#35D0A0]" />
              <h2 className="font-display text-2xl font-extrabold text-[#F5F7FA]">Quiz Completed!</h2>
              <div className="font-mono-num text-4xl font-extrabold text-[#F5C451]">{quizTotalPts} pts</div>
              <button onClick={() => setQuizSession(null)} className="rounded-lg bg-[#B6F23A] px-5 py-2 text-xs font-bold text-[#080B12]">
                Play Again
              </button>
            </div>
          ) : (
            (() => {
              const q = quizSession.questions[qIndex];
              return (
                <div key={q.id} className="animate-ball-pop space-y-4">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="text-[#98A3B3]">Q{qIndex + 1} / {quizSession.questions.length} · {q.category}</span>
                    <div className="flex items-center gap-2.5">
                      {/* Circular SVG Quiz Timer Ring */}
                      <div className="relative flex h-9 w-9 items-center justify-center" aria-label={`${quizSeconds} seconds remaining`}>
                        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
                          <circle cx="18" cy="18" r="15" stroke="#23334B" strokeWidth="3" fill="none" />
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            stroke={quizSeconds <= 5 ? '#FF4545' : '#FFB84D'}
                            strokeWidth="3"
                            fill="none"
                            strokeDasharray={94.2}
                            strokeDashoffset={94.2 * (1 - Math.max(0, Math.min(1, quizSeconds / 20)))}
                            strokeLinecap="round"
                            className="transition-[stroke-dashoffset] duration-700 ease-linear"
                          />
                        </svg>
                        <span className={`absolute text-[10px] font-extrabold ${quizSeconds <= 5 ? 'text-[#FF4545]' : 'text-[#F5F7FC]'}`}>
                          {quizSeconds}
                        </span>
                      </div>
                      <span className="font-bold text-[#F6C453]">{quizTotalPts} pts</span>
                    </div>
                  </div>
                  {quizSeconds === 0 && !quizFeedback && (
                    <div role="status" className="rounded-lg border border-[#FFB84D]/40 bg-[#FFB84D]/10 px-3 py-2 text-xs text-[#FFB84D]">
                      Timer expired — select an option to submit your answer and reveal the verified law.
                    </div>
                  )}
                  <h3 className="text-base font-bold text-[#F5F7FA]">{q.question}</h3>
                  <div className="grid gap-2.5">
                    {Object.entries(q.options).map(([key, label]) => (
                      <button
                        key={key}
                        disabled={Boolean(quizFeedback)}
                        onClick={() => answerQuiz(key)}
                        className={`rounded-lg border px-4 py-3 text-left text-xs font-semibold transition ${
                          quizFeedback && key === quizFeedback.correctOption
                            ? 'border-[#35D0A0] bg-[#35D0A0]/15 text-[#35D0A0]'
                            : 'border-[#223044] bg-[#101722] text-[#F5F7FA] hover:border-[#B6F23A]/50'
                        }`}
                      >
                        <span className="mr-2 font-mono-num text-[#687386]">{key}.</span> {label}
                      </button>
                    ))}
                  </div>
                  {quizFeedback && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#101722] p-3 text-xs">
                      <span className={quizFeedback.correct ? 'font-bold text-[#35D0A0]' : 'font-bold text-[#FF5263]'}>
                        {quizFeedback.correct ? `Correct! +${quizFeedback.pointsEarned} pts` : `Incorrect (Answer: ${quizFeedback.correctOption})`} · {quizFeedback.sourceNote}
                      </span>
                      <button
                        onClick={() => {
                          setQuizFeedback(null);
                          setQIndex((i) => i + 1);
                          setQuizSeconds(20);
                        }}
                        className="rounded bg-[#B6F23A] px-3 py-1.5 font-bold text-[#080B12]"
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* GAME 3: PREDICT THE NEXT BALL */}
      {tab === 'nextball' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#F5F7FA]">
                Predict the Next Delivery (Live Demo Match)
              </h2>
              <p className="text-xs text-[#98A3B3]">
                Entertainment mini-game evaluated on the next real simulator ball — separate from M4 over-runs predictions.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {BALL_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  disabled={!user}
                  onClick={() => predictNextBall(o.id)}
                  className="rounded-xl border border-[#223044] bg-[#101722] p-3.5 text-center hover:border-[#B6F23A] transition disabled:opacity-45"
                >
                  <div className="text-xs font-bold text-[#F5F7FA]">{o.label}</div>
                  <div className="mt-1 font-mono-num text-[10px] text-[#F5C451]">+{o.pts} pts</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#F5F7FA]">My Next-Ball Calls</h3>
            {myNextBalls.length === 0 ? (
              <p className="text-xs text-[#687386]">No next-ball calls yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {myNextBalls.map((bp) => (
                  <div key={bp.id} className="flex items-center justify-between rounded-lg bg-[#101722] px-3 py-2 text-xs font-mono-num">
                    <span className="text-[#F5F7FA]">#{bp.targetSeq} · {bp.predictedOutcome}</span>
                    <span className={bp.status === 'SCORED' ? (bp.correct ? 'text-[#35D0A0] font-bold' : 'text-[#687386]') : 'text-[#FFB84D]'}>
                      {bp.status === 'SCORED' ? `${bp.actualOutcome} (+${bp.pointsAwarded})` : 'PENDING'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* GAME 4: CRICKET CHALLENGE */}
      {tab === 'challenge' && (
        <div className="mx-auto max-w-xl rounded-xl border border-[#223044] bg-[#151E2B] p-6 space-y-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[#35D0A0]">Archive Match Challenge</span>
            {challenge?.provenance && (
              <span className="rounded bg-[#1B2635] px-2 py-0.5 text-[#FFB84D]">{challenge.provenance}</span>
            )}
          </div>
          {!challenge?.available ? (
            <p className="text-xs text-[#687386]">No completed matches available yet.</p>
          ) : (
            <>
              <p className="text-sm font-semibold text-[#F5F7FA]">{challenge.prompt}</p>
              <div className="grid grid-cols-2 gap-3">
                {challenge.options.map((opt) => (
                  <button
                    key={opt}
                    disabled={!user}
                    onClick={() => checkChallenge(opt)}
                    className="rounded-xl border border-[#223044] bg-[#101722] py-3 font-bold text-[#F5F7FA] hover:border-[#B6F23A] disabled:opacity-45"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {challengeResult && (
                <div className={`rounded-lg border p-3 text-xs ${challengeResult.correct ? 'border-[#35D0A0]/40 bg-[#35D0A0]/10 text-[#35D0A0]' : 'border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FF5263]'}`}>
                  {challengeResult.correct ? 'Spot on!' : `Not quite — winner was ${challengeResult.winner}.`} {challengeResult.resultSummary}
                </div>
              )}
              <button
                onClick={() => {
                  setChallengeResult(null);
                  arenaApi.challenge().then(setChallenge).catch(() => {});
                }}
                className="text-xs font-semibold text-[#B6F23A] hover:underline"
              >
                Next Challenge →
              </button>
            </>
          )}
        </div>
      )}

      {/* ARENA LEADERBOARD */}
      {tab === 'board' && (
        <div className="overflow-hidden rounded-xl border border-[#223044] bg-[#151E2B]">
          {leaderboard.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#687386]">No Arena scores recorded yet. Play a game to appear here!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#223044] bg-[#101722] text-[10px] font-semibold uppercase tracking-wider text-[#687386]">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3 text-right">Hand Wins</th>
                    <th className="px-4 py-3 text-right">Quiz Pts</th>
                    <th className="px-4 py-3 text-right">Next-Ball Pts</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2534] font-mono-num">
                  {leaderboard.map((row) => (
                    <tr key={row.userId}>
                      <td className="px-4 py-3 font-bold text-[#98A3B3]">#{row.rank}</td>
                      <td className="px-4 py-3 font-sans font-semibold text-[#F5F7FA]">{row.displayName}</td>
                      <td className="px-4 py-3 text-right text-[#35D0A0]">{row.handCricketWins}</td>
                      <td className="px-4 py-3 text-right text-[#F5F7FA]">{row.quizPoints}</td>
                      <td className="px-4 py-3 text-right text-[#F5F7FA]">{row.nextBallPoints}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#F5C451]">{row.totalPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
