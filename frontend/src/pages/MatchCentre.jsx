import React, { Suspense, lazy, useEffect, useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bot,
  ClipboardList,
  Compass,
  FileText,
  LineChart,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { matchApi, predictionApi, chatApi, aiApi, authApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import { useAuthStore } from '../store/authStore';
import Scoreboard from '../components/match/Scoreboard';
import CommentaryFeed from '../components/match/CommentaryFeed';
import PredictionCard from '../components/features/PredictionCard';
import ChatPanel from '../components/features/ChatPanel';
import MomentumChart from '../components/charts/MomentumChart';
import ChartCard from '../components/ui/ChartCard';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import BallBadge from '../components/common/BallBadge';
import { useSpeechInput } from '../hooks/useSpeechInput';
import { saveSnapshot, loadSnapshot } from '../utils/offlineCache';
import { AiTypingIndicator } from '../components/animations/CricketAnimations';
import EffectsStage from '../motion/EffectsStage';
import SinceYouLeftBanner from '../motion/effects/SinceYouLeftBanner';
import PredictionRevealCard from '../motion/effects/PredictionRevealCard';
import AchievementUnlockCard from '../motion/effects/AchievementUnlockCard';
import { useMatchEffects } from '../motion/useMatchEffects';
import { playSound } from '../motion/soundEngine';
import { SPRINGS } from '../motion/tokens';
import { sortBallsDesc } from '../utils/cricketFormat';

const DevTriggerPanel = import.meta.env.DEV
  ? lazy(() => import('../motion/DevTriggerPanel'))
  : null;

export default function MatchCentre() {
  const { matchKey = 'demo' } = useParams();
  const { user } = useAuthStore();

  const [scorecard, setScorecard] = useState(null);
  const [balls, setBalls] = useState([]);
  const [commentary, setCommentary] = useState([]);
  const [chat, setChat] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [predState, setPredState] = useState(null);
  const [consensus, setConsensus] = useState(null);
  const [wsStatus, setWsStatus] = useState('connecting');
  const [offlineMode, setOfflineMode] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('commentary');
  const [selectedInnings, setSelectedInnings] = useState(null);

  const [chatText, setChatText] = useState('');
  const [chatError, setChatError] = useState('');
  const [chatSending, setChatSending] = useState(false);

  const [askQuestion, setAskQuestion] = useState('');
  const [askHistory, setAskHistory] = useState([]);
  const [askLoading, setAskLoading] = useState(false);
  const [predFeedback, setPredFeedback] = useState(null);
  const [revealPrediction, setRevealPrediction] = useState(null);
  const [unlockedAchievement, setUnlockedAchievement] = useState(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const scoreboardSentinelRef = useRef(null);
  const seenAchievementsRef = useRef(new Set());
  const ballsRef = useRef([]);
  const scorecardRef = useRef(null);
  const effects = useMatchEffects();

  useEffect(() => {
    ballsRef.current = balls;
  }, [balls]);

  useEffect(() => {
    scorecardRef.current = scorecard;
  }, [scorecard]);

  useEffect(() => {
    if (!user) {
      seenAchievementsRef.current.clear();
      return;
    }
    authApi.myAchievements().then((list) => {
      seenAchievementsRef.current = new Set((list || []).map((a) => a.id));
    }).catch(() => {});
  }, [user]);

  const checkNewAchievements = () => {
    if (!user) return;
    authApi.myAchievements().then((list) => {
      const fresh = (list || []).find((a) => !seenAchievementsRef.current.has(a.id));
      (list || []).forEach((a) => seenAchievementsRef.current.add(a.id));
      if (fresh) {
        setUnlockedAchievement(fresh);
        playSound('POINTS');
      }
    }).catch(() => {});
  };

  useEffect(() => {
    const el = scoreboardSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      { rootMargin: '-56px 0px 0px 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, scorecard?.id]);

  const socketRef = useRef(null);
  const voice = useSpeechInput((transcript) => {
    setAskQuestion(transcript);
    setActiveTab('ask');
  });

  const refreshScorecard = async () => {
    try {
      const sc = await matchApi.scorecard(matchKey);
      setScorecard(sc);
      setSelectedInnings((prev) => prev || sc.innings?.[sc.innings.length - 1]?.inningsNumber || 1);
      saveSnapshot(`scorecard_${matchKey}`, sc);
      setOfflineMode(false);
      return sc;
    } catch (err) {
      const cached = await loadSnapshot(`scorecard_${matchKey}`);
      if (cached?.data) {
        setScorecard(cached.data);
        setLastSyncedAt(cached.savedAt || null);
        setOfflineMode(true);
        return cached.data;
      }
      setError(err.friendlyMessage || 'Could not load match scorecard.');
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setBalls([]);
    setCommentary([]);
    setChat([]);
    setAskHistory([]);
    setSelectedInnings(null);

    async function bootstrap() {
      const [sc, initialBalls, comm, msgs, sums, pState, cons] = await Promise.all([
        refreshScorecard(),
        matchApi.balls(matchKey).catch(() => []),
        matchApi.commentary(matchKey).catch(() => []),
        chatApi.list(matchKey).catch(() => []),
        matchApi.summaries(matchKey).catch(() => []),
        predictionApi.state(matchKey).catch(() => null),
        aiApi.matchConsensus(matchKey).catch(() => null),
      ]);
      if (!active) return;

      setBalls(sortBallsDesc(initialBalls));
      setCommentary(comm);
      setChat(msgs);
      setSummaries(sums);
      setPredState(pState);
      setConsensus(cons);
      setLoading(false);

      const initialSeq = sc?.latestSequenceNo || (initialBalls.length ? Math.max(...initialBalls.map((b) => Number(b.seq ?? b.sequenceNo ?? 0))) : 0);
      effects.resetForStream(initialSeq);

      socketRef.current?.disconnect();
      const client = new MatchSocketClient(matchKey, {
        initialSeq,
        onStatus: (status) => {
          setWsStatus(status);
          effects.handleStatusChange(status);
        },
        onEvent: (ev) => {
          if (ev.type === 'sync_complete') {
            effects.handleSyncComplete(ev);
            return;
          }
          if (ev.type === 'ball') {
            const evSeq = Number(ev.seq ?? ev.sequenceNo ?? 0);
            let updatedBalls = ballsRef.current;
            if (!updatedBalls.some((b) => Number(b.seq ?? b.sequenceNo) === evSeq)) {
              updatedBalls = sortBallsDesc([ev, ...updatedBalls]).slice(0, 300);
              ballsRef.current = updatedBalls;
              setBalls(updatedBalls);
            }
            refreshScorecard();
            predictionApi.state(matchKey).then(setPredState).catch(() => {});

            const overNo = ev.over ?? ev.overNumber;
            const innNo = ev.innings;
            const overChips = updatedBalls.filter(
              (b) => (b.over ?? b.overNumber) === overNo && b.innings === innNo
            );
            effects.handleBallEvent(ev, overChips);

            if (
              !ev.replayed &&
              ev.wicket &&
              localStorage.getItem('krikbuzz_wicket_alerts') === 'true' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              new Notification('WICKET — Krikbuzz Live', {
                body: `${ev.totalRuns}/${ev.wickets} (${ev.overs})`,
              });
            }
          } else if (ev.type === 'commentary') {
            setCommentary((prev) => {
              const key = ev.ballId ?? ev.sequenceNo;
              if (prev.some((c) => (c.ballId ?? c.sequenceNo) === key)) return prev;
              return [ev, ...prev].slice(0, 200);
            });
          } else if (ev.type === 'chat') {
            setChat((prev) => {
              if (prev.some((m) => m.id === ev.id)) return prev;
              return [...prev, { id: ev.id, userId: ev.userId, username: ev.username, text: ev.text, createdAt: ev.timestamp }];
            });
          } else if (ev.type === 'prediction_locked') {
            predictionApi.state(matchKey).then(setPredState).catch(() => {});
          } else if (ev.type === 'prediction_scored') {
            predictionApi.state(matchKey).then(setPredState).catch(() => {});
            if (user) {
              predictionApi.mine(matchKey).then((list) => {
                const matched = (list || []).find(
                  (p) => Number(p.innings) === Number(ev.innings) && Number(p.over) === Number(ev.over)
                );
                if (matched) {
                  setRevealPrediction(matched);
                  if (Number(matched.points ?? 0) > 0) playSound('POINTS');
                }
              }).catch(() => {});
              checkNewAchievements();
            }
          } else if (ev.type === 'innings_completed') {
            matchApi.summaries(matchKey).then(setSummaries).catch(() => {});
            refreshScorecard().then((scNext) => {
              const inn = scNext?.innings?.[scNext.innings.length - 1];
              if (inn) {
                effects.showInningsBreak({
                  title: `End of Innings ${inn.inningsNumber} — ${inn.battingTeamName}`,
                  scoreText: `${inn.battingTeamShort} ${inn.totalRuns}/${inn.wickets} (${inn.overs} ov)`,
                  targetText: `${inn.bowlingTeamName} need ${inn.totalRuns + 1} runs to win.`,
                });
              }
            });
          } else if (ev.type === 'match_completed') {
            matchApi.summaries(matchKey).then(setSummaries).catch(() => {});
            refreshScorecard().then((scNext) => {
              effects.showMatchResult({
                resultText: scNext?.resultSummary || 'Match Complete',
                matchTitle: scNext?.title || '',
                matchKey,
              });
            });
          }
        },
      });
      socketRef.current = client;
      client.connect();
    }

    bootstrap();
    return () => {
      active = false;
      effects.dismissEffect();
      socketRef.current?.disconnect();
    };
  }, [matchKey]);

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !user) return;
    setChatError('');
    setChatSending(true);
    try {
      await chatApi.send(matchKey, chatText.trim());
      setChatText('');
    } catch (err) {
      const code = err.response?.status;
      if (code === 422) {
        setChatError(`Blocked by moderation (HTTP 422): ${err.friendlyMessage}`);
      } else if (code === 429) {
        setChatError(`Rate limit exceeded (HTTP 429): ${err.friendlyMessage}`);
      } else {
        setChatError(err.friendlyMessage || 'Message failed to send.');
      }
    } finally {
      setChatSending(false);
    }
  };

  const handleAsk = async (e, preset) => {
    if (e) e.preventDefault();
    const q = (preset || askQuestion).trim();
    if (!q || !user) return;
    setAskLoading(true);
    setAskQuestion('');
    try {
      const res = await aiApi.ask(matchKey, q);
      setAskHistory((prev) => [res, ...prev]);
    } catch (err) {
      setAskHistory((prev) => [
        { question: q, intent: 'ERROR', answer: err.friendlyMessage || 'Sign in to ask AI.', source: 'ERROR' },
        ...prev,
      ]);
    } finally {
      setAskLoading(false);
    }
  };

  const handleQuickPredict = async (bucket) => {
    if (!user || !predState) return;
    setPredFeedback(null);
    try {
      await predictionApi.submit(matchKey, {
        bucket,
        innings: predState.currentInnings,
        over: predState.openForOver,
      });
      playSound('LOCK');
      setPredFeedback({ ok: true, text: `Locked in ${bucket} runs for Over ${predState.openForOver}.` });
      predictionApi.state(matchKey).then(setPredState).catch(() => {});
      checkNewAchievements();
    } catch (err) {
      setPredFeedback({ ok: false, text: err.friendlyMessage || 'Prediction rejected.' });
    }
  };

  const currentInn = scorecard?.innings?.[scorecard.innings.length - 1];
  const viewedInn = scorecard?.innings?.find((i) => i.inningsNumber === selectedInnings) || currentInn;
  const totalOpenVotes = Object.values(predState?.openOverDistribution || {}).reduce((s, n) => s + n, 0);

  const tabs = [
    { id: 'commentary', label: 'Commentary', icon: Radio },
    { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
    { id: 'overs', label: 'Overs', icon: LineChart },
    { id: 'predict', label: 'Predict', icon: Trophy },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'ask', label: 'Ask AI', icon: Bot },
    { id: 'summary', label: 'Summary', icon: FileText },
    { id: 'viewpoints', label: 'Viewpoints', icon: Compass },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <EffectsStage
        activeEffect={effects.activeEffect}
        inningsBreak={effects.inningsBreak}
        announcement={effects.announcement}
        onSkip={effects.dismissEffect}
        onDismissInningsBreak={effects.dismissInningsBreak}
      />
      <PredictionRevealCard
        prediction={revealPrediction}
        onDismiss={() => setRevealPrediction(null)}
      />
      <AchievementUnlockCard
        achievement={unlockedAchievement}
        onDismiss={() => setUnlockedAchievement(null)}
      />
      {DevTriggerPanel && (
        <Suspense fallback={null}>
          <DevTriggerPanel effects={effects} />
        </Suspense>
      )}
      <SinceYouLeftBanner
        summary={effects.sinceYouLeft}
        onDismiss={effects.dismissSinceYouLeft}
      />
      {error && !scorecard && <ErrorState message={error} onRetry={refreshScorecard} />}

      {/* Compact Sticky Mobile Score Bar (appears only when main scoreboard scrolls out of view) */}
      {showStickyBar && currentInn && (
        <div className="kb-header-surface fixed inset-x-0 top-14 z-30 flex items-center justify-between border-b border-[#223044] px-4 py-2 lg:hidden animate-commentary-in">
          <div className="flex items-center gap-2 min-w-0">
            {scorecard.status === 'LIVE' && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4545] animate-live-dot" />
            )}
            <span className="truncate text-xs font-bold text-[#F5F7FA]">
              {currentInn.battingTeamShort}
            </span>
            <span className="font-mono-num text-sm font-extrabold text-[#F5F7FA]">
              {currentInn.totalRuns}/{currentInn.wickets}
            </span>
            <span className="font-mono-num text-[11px] text-[#98A3B3]">
              ({currentInn.overs})
            </span>
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#B6F23A]">
            RR {currentInn.runRate}
          </span>
        </div>
      )}

      {/* Top Scoreboard (score, wickets, overs, run rate, target, recent balls strip) */}
      <div ref={scoreboardSentinelRef}>
        {loading && !scorecard ? (
          <LoadingState rows={3} />
        ) : (
          <Scoreboard
            scorecard={scorecard}
            wsStatus={wsStatus}
            offlineMode={offlineMode}
            lastSyncedAt={lastSyncedAt}
            scoreboardEvent={effects.activeEffect}
            actions={
              <div className="flex items-center gap-2">
                <Link
                  to={`/analytics?match=${matchKey}`}
                  className="rounded-md border border-[#223044] bg-[#151E2B] px-2.5 py-1 text-[11px] font-semibold text-[#98A3B3] hover:text-[#F5F7FA]"
                >
                  Analytics
                </Link>
                <Link
                  to={`/ai-review?match=${matchKey}`}
                  className="rounded-md border border-[#35D0A0]/40 bg-[#35D0A0]/12 px-2.5 py-1 text-[11px] font-semibold text-[#35D0A0] hover:bg-[#35D0A0]/20"
                >
                  AI Analyst
                </Link>
              </div>
            }
          />
        )}
      </div>

      {/* Full-width Match Centre Tabs with sliding active indicator */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Match centre sections">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'text-[#080B12]'
                  : 'border border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="kb-mc-active-tab"
                  transition={SPRINGS.pill}
                  className="absolute inset-0 rounded-lg bg-[#B6F23A]"
                />
              )}
              <t.icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Tab Content Column */}
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 sm:p-5">
            {activeTab === 'commentary' && (
              <CommentaryFeed balls={balls} commentary={commentary} maxHeight="560px" />
            )}

            {activeTab === 'scorecard' && viewedInn && (
              <div className="space-y-6">
                {scorecard?.innings?.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {scorecard.innings.map((inn) => (
                      <button
                        key={inn.inningsNumber}
                        onClick={() => setSelectedInnings(inn.inningsNumber)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          viewedInn.inningsNumber === inn.inningsNumber
                            ? 'bg-[#B6F23A]/15 text-[#B6F23A] ring-1 ring-[#B6F23A]/40'
                            : 'bg-[#101722] text-[#98A3B3]'
                        }`}
                      >
                        {inn.battingTeamShort} ({inn.totalRuns}/{inn.wickets})
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#B6F23A]">
                    Batting — {viewedInn.battingTeamName}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-[#223044] text-[#687386]">
                        <tr>
                          <th className="py-2 text-left font-semibold">Batter</th>
                          <th className="py-2 text-right font-semibold">R</th>
                          <th className="py-2 text-right font-semibold">B</th>
                          <th className="py-2 text-right font-semibold">4s</th>
                          <th className="py-2 text-right font-semibold">6s</th>
                          <th className="py-2 text-right font-semibold">SR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2534] font-mono-num">
                        {viewedInn.batting.map((bt) => (
                          <tr key={bt.playerId} className="hover:bg-[#1B2635]/40">
                            <td className="py-2.5 pr-3 font-sans">
                              <span className="font-semibold text-[#F5F7FA]">{bt.playerName}</span>
                              <span className="ml-2 text-[11px] text-[#687386]">{bt.dismissalText}</span>
                            </td>
                            <td className="py-2.5 text-right font-bold text-[#F5F7FA]">{bt.runs}</td>
                            <td className="py-2.5 text-right text-[#98A3B3]">{bt.balls}</td>
                            <td className="py-2.5 text-right text-[#35D0A0]">{bt.fours}</td>
                            <td className="py-2.5 text-right text-[#F5C451]">{bt.sixes}</td>
                            <td className="py-2.5 text-right text-[#98A3B3]">{bt.strikeRate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#35D0A0]">
                    Bowling — {viewedInn.bowlingTeamName}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-[#223044] text-[#687386]">
                        <tr>
                          <th className="py-2 text-left font-semibold">Bowler</th>
                          <th className="py-2 text-right font-semibold">O</th>
                          <th className="py-2 text-right font-semibold">R</th>
                          <th className="py-2 text-right font-semibold">W</th>
                          <th className="py-2 text-right font-semibold">Econ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2534] font-mono-num">
                        {viewedInn.bowling.map((bw) => (
                          <tr key={bw.playerId} className="hover:bg-[#1B2635]/40">
                            <td className="py-2.5 pr-3 font-sans font-semibold text-[#F5F7FA]">{bw.playerName}</td>
                            <td className="py-2.5 text-right text-[#98A3B3]">{bw.overs}</td>
                            <td className="py-2.5 text-right text-[#98A3B3]">{bw.runsConceded}</td>
                            <td className="py-2.5 text-right font-bold text-[#FF5263]">{bw.wickets}</td>
                            <td className="py-2.5 text-right text-[#98A3B3]">{bw.economy}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {viewedInn.fallOfWickets?.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF5263]">
                      Fall of Wickets
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {viewedInn.fallOfWickets.map((f) => (
                        <span
                          key={f.wicketNumber}
                          className="rounded-md border border-[#223044] bg-[#101722] px-2.5 py-1 font-mono-num text-[11px] text-[#98A3B3]"
                        >
                          <strong className="text-[#FF5263]">{f.score}/{f.wicketNumber}</strong> ({f.batterName}, {f.overs})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'overs' && currentInn && (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {(currentInn.overSummaries || []).slice().reverse().map((ov) => (
                  <div
                    key={ov.overNumber}
                    className="flex flex-col gap-2.5 rounded-lg border border-[#223044] bg-[#101722] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono-num font-bold text-[#B6F23A]">Over {ov.overNumber}</span>
                        <span className="text-[#98A3B3]">{ov.bowlerName}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ov.deliveries.map((sym, i) => (
                          <BallBadge key={`${ov.overNumber}-${i}`} symbol={sym} size="sm" />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 font-mono-num text-xs">
                      <span className="font-bold text-[#F5F7FA]">{ov.runs} runs</span>
                      {ov.wickets > 0 && <span className="font-bold text-[#FF5263]">{ov.wickets} wkt</span>}
                      <span className="text-[#687386]">Total {ov.cumulativeRuns}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'predict' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F5F7FA]">
                      Over {predState?.openForOver ?? '—'} Prediction Window
                    </h3>
                    <p className="text-xs text-[#98A3B3]">
                      Locks in ~{predState?.estimatedSecondsUntilLock ?? 0}s · Exact 10 pts · Adjacent 3 pts · Miss 0 pts
                    </p>
                  </div>
                  <Link to="/predictions" className="text-xs font-semibold text-[#B6F23A] hover:underline">
                    Full Arena →
                  </Link>
                </div>

                {predFeedback && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      predFeedback.ok
                        ? 'border-[#35D0A0]/40 bg-[#35D0A0]/10 text-[#35D0A0]'
                        : 'border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FF5263]'
                    }`}
                  >
                    {predFeedback.text}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { id: '0-5', label: '0–5', desc: 'Quiet / wicket over' },
                    { id: '6-10', label: '6–10', desc: 'Steady scoring over' },
                    { id: '11+', label: '11+', desc: 'Boundary-heavy over' },
                  ].map((b) => (
                    <PredictionCard
                      key={b.id}
                      bucket={b.id}
                      label={`${b.label} Runs`}
                      description={b.desc}
                      votes={predState?.openOverDistribution?.[b.id] || 0}
                      totalVotes={totalOpenVotes}
                      disabled={!user || !predState?.openOverAccepting}
                      onSelect={handleQuickPredict}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <ChatPanel
                messages={chat}
                user={user}
                wsStatus={wsStatus}
                value={chatText}
                onChange={setChatText}
                onSubmit={handleSendChat}
                sending={chatSending}
                error={chatError}
                heightClass="h-[460px]"
              />
            )}

            {activeTab === 'ask' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Who is the top scorer?',
                    'What is the current run rate?',
                    'How many runs did the last over produce?',
                    'Who hit the most sixes?',
                    'Who will win the next World Cup?',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={!user || askLoading}
                      onClick={() => handleAsk(null, q)}
                      className="rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-1.5 text-[11px] text-[#98A3B3] hover:border-[#35D0A0]/50 hover:text-[#F5F7FA] disabled:opacity-45"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAsk} className="flex gap-2">
                  <input
                    value={askQuestion}
                    onChange={(e) => setAskQuestion(e.target.value)}
                    disabled={!user}
                    placeholder={user ? 'Ask verified statistics about this match…' : 'Sign in to ask Match AI'}
                    className="min-w-0 flex-1 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
                  />
                  {voice.supported && (
                    <button
                      type="button"
                      onClick={voice.startListening}
                      aria-label="Voice input"
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        voice.listening
                          ? 'border-[#FF5263] bg-[#FF5263]/15 text-[#FF5263]'
                          : 'border-[#223044] bg-[#101722] text-[#98A3B3]'
                      }`}
                    >
                      {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!user || askLoading || !askQuestion.trim()}
                    className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12] disabled:opacity-45"
                  >
                    {askLoading ? 'Checking…' : 'Ask'}
                  </button>
                </form>

                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {askLoading && (
                    <div className="inline-flex items-center gap-2 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#98A3B3]">
                      <AiTypingIndicator /> <span>Querying verified match statistics…</span>
                    </div>
                  )}
                  {askHistory.map((item, idx) => (
                    <div key={idx} className="animate-ball-pop rounded-lg border border-[#223044] bg-[#101722] p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#F5F7FA]">{item.question}</span>
                        <span
                          className={`rounded bg-[#1B2635] px-2 py-0.5 font-mono-num text-[10px] ${
                            item.source === 'ERROR' ? 'text-[#FF4545]' : 'text-[#35D0A0]'
                          }`}
                        >
                          {item.source}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#98A3B3]">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'summary' && (
              <div className="space-y-3">
                {summaries.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#687386]">
                    Innings summaries generate automatically when an innings finishes.
                  </p>
                ) : (
                  summaries.map((s) => (
                    <div key={s.id} className="rounded-lg border border-[#223044] bg-[#101722] p-4 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="rounded bg-[#35D0A0]/15 px-2 py-0.5 font-bold uppercase text-[#35D0A0]">
                          {s.summaryType}
                        </span>
                        <span className="font-mono-num text-[#687386]">{s.source}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#F5F7FA]">{s.headline}</h4>
                      <p className="text-xs leading-relaxed text-[#98A3B3]">{s.summaryText}</p>
                      {s.highlights?.length > 0 && (
                        <ul className="list-inside list-disc space-y-1 text-xs text-[#98A3B3]">
                          {s.highlights.map((h, i) => <li key={i}>{h}</li>)}
                        </ul>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'viewpoints' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#F5F7FA]">Community Viewpoints</h3>
                    <p className="text-xs text-[#687386]">
                      {consensus?.totalViewpoints || 0} logged · Avg confidence {consensus?.averageConfidence || 0}%
                    </p>
                  </div>
                  <Link
                    to={`/ai-review?match=${matchKey}`}
                    className="rounded-lg bg-[#B6F23A] px-3 py-1.5 text-xs font-bold text-[#080B12]"
                  >
                    Record Viewpoint
                  </Link>
                </div>
                {(consensus?.viewpoints || []).map((v) => (
                  <div key={v.id} className="rounded-lg border border-[#223044] bg-[#101722] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#35D0A0]">{v.userName} · {v.subjectType}</span>
                      <span className="font-mono-num text-[#F5C451]">Align {v.alignmentScore}/100</span>
                    </div>
                    <p className="text-[#F5F7FA]">{v.predictedViewpoint}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Analytics Rail */}
        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <MomentumChart
            overSummaries={currentInn?.overSummaries || []}
            teamShort={currentInn?.battingTeamShort || ''}
            height={230}
          />

          {currentInn?.phaseBreakdown?.length > 0 && (
            <ChartCard title="Phase Scoring" badge="Live Data">
              <div className="space-y-2">
                {currentInn.phaseBreakdown.map((p) => (
                  <div key={p.phase} className="flex items-center justify-between rounded-lg bg-[#101722] px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold text-[#F5F7FA]">{p.phase}</span>
                      <span className="ml-1.5 text-[#687386]">({p.overRange})</span>
                    </div>
                    <div className="font-mono-num">
                      <span className="text-[#F5F7FA]">{p.runs}/{p.wickets}</span>
                      <span className="ml-2 font-semibold text-[#B6F23A]">RR {p.runRate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>
          )}

          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-[#F5F7FA]">
              Deep Analytics &amp; AI Analyst
            </h3>
            <p className="text-xs leading-relaxed text-[#98A3B3]">
              Open Worm &amp; Run-Rate charts or compare this match against stored history in the AI Analyst workspace.
            </p>
            <div className="flex gap-2">
              <Link
                to={`/analytics?match=${matchKey}`}
                className="flex-1 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-center text-xs font-semibold text-[#F5F7FA] hover:border-[#35D0A0]/50"
              >
                Analytics
              </Link>
              <Link
                to={`/ai-review?match=${matchKey}`}
                className="flex-1 rounded-lg bg-[#35D0A0] px-3 py-2 text-center text-xs font-bold text-[#080B12] hover:opacity-90"
              >
                AI Analyst
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
