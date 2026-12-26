import React, { useEffect, useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bot,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Send,
  Sparkles,
  Trophy,
  BarChart2,
  ClipboardList,
  Compass,
  FileText,
  WifiOff,
} from 'lucide-react';
import { matchApi, predictionApi, chatApi, aiApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import { useAuthStore } from '../store/authStore';
import BallBadge from '../components/common/BallBadge';
import AiInlineChart from '../components/charts/AiInlineChart';
import { useSpeechInput } from '../hooks/useSpeechInput';
import { saveSnapshot, loadSnapshot } from '../utils/offlineCache';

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
  const [activeTab, setActiveTab] = useState('commentary');
  const [selectedInnings, setSelectedInnings] = useState(null);

  const [chatText, setChatText] = useState('');
  const [chatError, setChatError] = useState('');
  const [chatSending, setChatSending] = useState(false);

  const [askQuestion, setAskQuestion] = useState('');
  const [askHistory, setAskHistory] = useState([]);
  const [askLoading, setAskLoading] = useState(false);

  const [predFeedback, setPredFeedback] = useState('');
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
      return sc;
    } catch {
      const cached = await loadSnapshot(`scorecard_${matchKey}`);
      if (cached?.data) {
        setScorecard(cached.data);
        setOfflineMode(true);
      }
      return null;
    }
  };

  useEffect(() => {
    let active = true;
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

      setBalls([...initialBalls].reverse());
      setCommentary(comm);
      setChat(msgs);
      setSummaries(sums);
      setPredState(pState);
      setConsensus(cons);

      const initialSeq = sc?.latestSequenceNo || (initialBalls.length ? initialBalls[initialBalls.length - 1].seq : 0);

      socketRef.current?.disconnect();
      const client = new MatchSocketClient(matchKey, {
        initialSeq,
        onStatus: setWsStatus,
        onEvent: (ev) => {
          if (ev.type === 'ball') {
            setBalls((prev) => {
              if (prev.some((b) => b.seq === ev.seq)) return prev;
              return [ev, ...prev].slice(0, 120);
            });
            refreshScorecard();
            predictionApi.state(matchKey).then(setPredState).catch(() => {});

            if (ev.wicket && localStorage.getItem('krikbuzz_wicket_alerts') === 'true' && 'Notification' in window && Notification.permission === 'granted') {
              new Notification('WICKET! — Krikbuzz Live', {
                body: `${ev.dismissedPlayerName || 'Batter'} dismissed! Score: ${ev.totalRuns}/${ev.wickets} (${ev.overs})`,
              });
            }
          } else if (ev.type === 'commentary') {
            setCommentary((prev) => {
              if (prev.some((c) => c.ballId === ev.ballId)) return prev;
              return [ev, ...prev].slice(0, 120);
            });
          } else if (ev.type === 'chat') {
            setChat((prev) => {
              if (prev.some((m) => m.id === ev.id)) return prev;
              return [...prev, { id: ev.id, username: ev.username, text: ev.text, createdAt: ev.timestamp }];
            });
          } else if (ev.type === 'prediction_locked' || ev.type === 'prediction_scored') {
            predictionApi.state(matchKey).then(setPredState).catch(() => {});
          } else if (ev.type === 'innings_completed' || ev.type === 'match_completed') {
            matchApi.summaries(matchKey).then(setSummaries).catch(() => {});
            refreshScorecard();
          }
        },
      });
      socketRef.current = client;
      client.connect();
    }

    bootstrap();
    return () => {
      active = false;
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
        setChatError(`Slow down! Rate limit (HTTP 429): ${err.friendlyMessage}`);
      } else {
        setChatError(err.friendlyMessage || 'Could not send message');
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
        { question: q, intent: 'ERROR', answer: err.friendlyMessage || 'Sign in to ask AI', source: 'ERROR' },
        ...prev,
      ]);
    } finally {
      setAskLoading(false);
    }
  };

  const handleQuickPredict = async (bucket) => {
    if (!user || !predState) return;
    setPredFeedback('');
    try {
      await predictionApi.submit(matchKey, {
        bucket,
        innings: predState.currentInnings,
        over: predState.openForOver,
      });
      setPredFeedback(`Saved ${bucket} runs prediction for Over ${predState.openForOver}!`);
      predictionApi.state(matchKey).then(setPredState).catch(() => {});
    } catch (err) {
      setPredFeedback(err.friendlyMessage || 'Prediction rejected');
    }
  };

  const currentInn = scorecard?.innings?.[scorecard.innings.length - 1];
  const viewedInn =
    scorecard?.innings?.find((i) => i.inningsNumber === selectedInnings) || currentInn;

  const commentaryBySeq = new Map(commentary.map((c) => [c.sequenceNo, c.text]));

  const momentumChart = currentInn?.overSummaries?.length
    ? {
        chartType: 'over_comparison',
        title: `Over-by-Over Runs (${currentInn.battingTeamShort})`,
        series: ['Runs'],
        data: currentInn.overSummaries.map((o) => ({
          label: `Ov ${o.overNumber}`,
          Runs: o.runs,
        })),
      }
    : null;

  const tabs = [
    { id: 'commentary', label: 'Ball Feed', icon: Radio },
    { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
    { id: 'predict', label: 'Predict Over', icon: Trophy },
    { id: 'chat', label: 'Fan Chat', icon: MessageSquare },
    { id: 'ask', label: 'Ask Match AI', icon: Bot },
    { id: 'summary', label: 'AI Summary', icon: FileText },
    { id: 'viewpoints', label: 'Viewpoints', icon: Compass },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Live Broadcast Scoreboard Header */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/25 p-6 shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ring-1 ${
                scorecard?.status === 'LIVE'
                  ? 'bg-red-500/20 text-red-400 ring-red-500/40'
                  : 'bg-slate-800 text-slate-300 ring-slate-700'
              }`}
            >
              {scorecard?.status === 'LIVE' && (
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-live-dot" />
              )}
              {scorecard?.status || 'LOADING'}
            </span>
            <span className="text-xs font-semibold text-slate-300">{scorecard?.title}</span>
            <span className="text-xs text-slate-500">· {scorecard?.venue}</span>
            {offlineMode && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                <WifiOff className="h-3 w-3" /> Offline Snapshot
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-[11px] text-slate-400">
              WS:{' '}
              <span className={wsStatus === 'live' ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                {wsStatus}
              </span>{' '}
              · seq #{scorecard?.latestSequenceNo ?? 0}
            </span>
            <Link
              to={`/ai-review?match=${matchKey}`}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" /> Review &amp; History
            </Link>
          </div>
        </div>

        {currentInn ? (
          <div className="grid gap-6 md:grid-cols-12 items-center">
            <div className="md:col-span-6 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                {currentInn.battingTeamName} · Innings {currentInn.inningsNumber}
              </div>
              <div className="flex items-baseline gap-4">
                <span className="font-mono-num text-5xl font-extrabold tracking-tight text-white">
                  {currentInn.totalRuns}/{currentInn.wickets}
                </span>
                <span className="font-mono-num text-lg text-slate-300">
                  ({currentInn.overs} ov)
                </span>
              </div>
              <div className="flex flex-wrap gap-4 pt-1 font-mono-num text-xs text-slate-300">
                <span>CRR: <strong className="text-emerald-300">{currentInn.runRate}</strong></span>
                <span>Extras: <strong>{currentInn.extras?.total ?? 0}</strong></span>
                {currentInn.targetRuns && (
                  <>
                    <span className="text-amber-300">Target: <strong>{currentInn.targetRuns}</strong></span>
                    <span className="text-amber-300">Need {currentInn.runsNeeded} off {currentInn.ballsRemaining} (RRR {currentInn.requiredRunRate})</span>
                  </>
                )}
              </div>
            </div>

            <div className="md:col-span-6 space-y-3">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Striker</div>
                  <div className="mt-0.5 truncate font-semibold text-white">
                    {scorecard.strikerName || '—'} *
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Non-Striker</div>
                  <div className="mt-0.5 truncate font-semibold text-slate-200">
                    {scorecard.nonStrikerName || '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Bowler</div>
                  <div className="mt-0.5 truncate font-semibold text-sky-300">
                    {scorecard.bowlerName || '—'}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Deliveries
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(currentInn.recentDeliveries || []).map((sym, i) => (
                    <BallBadge key={`${i}-${sym}`} symbol={sym} size="sm" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-sm text-slate-400">Loading scoreboard...</div>
        )}

        {scorecard && (
          <div>
            <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-400">
              <span>{scorecard.team1Name} · {scorecard.estimatedWinProbTeam1}%</span>
              <span className="text-[10px] text-slate-500">Estimated win probability (not guaranteed)</span>
              <span>{scorecard.team2Name} · {scorecard.estimatedWinProbTeam2}%</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
              <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${scorecard.estimatedWinProbTeam1}%` }} />
              <div className="bg-amber-400 transition-all duration-500" style={{ width: `${scorecard.estimatedWinProbTeam2}%` }} />
            </div>
          </div>
        )}
      </section>

      {/* Main Grid: Tabs + Live Momentum Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 min-h-[420px]">
            {/* BALL FEED & AI COMMENTARY */}
            {activeTab === 'commentary' && (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {balls.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6 text-center">Waiting for next delivery...</p>
                ) : (
                  balls.map((b) => {
                    const sym = b.wicket
                      ? 'W'
                      : b.extraType === 'WIDE'
                      ? 'Wd'
                      : b.extraType === 'NO_BALL'
                      ? (b.batterRuns > 0 ? `${b.batterRuns}+Nb` : 'Nb')
                      : String(b.runs ?? b.totalRuns ?? 0);
                    const line = b.commentary || commentaryBySeq.get(b.seq || b.sequenceNo);
                    return (
                      <div
                        key={b.seq || b.sequenceNo}
                        className="animate-ball-pop flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5"
                      >
                        <div className="flex flex-col items-center gap-1 pt-0.5">
                          <BallBadge symbol={sym} size="sm" />
                          <span className="font-mono-num text-[10px] text-slate-500">
                            {b.over ?? b.overNumber}.{b.ball ?? b.deliveryInOver}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-white">
                              {b.bowlerName || 'Bowler'} to {b.strikerName || 'Batter'}
                            </span>
                            <span className="font-mono-num text-[10px] text-slate-500">
                              seq #{b.seq ?? b.sequenceNo}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                            {line || `${b.runs ?? b.totalRuns} run(s) on this delivery.${b.wicket ? ' WICKET!' : ''}`}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* FULL SCORECARD */}
            {activeTab === 'scorecard' && (
              <div className="space-y-5">
                {scorecard?.innings?.length > 1 && (
                  <div className="flex gap-2">
                    {scorecard.innings.map((inn) => (
                      <button
                        key={inn.inningsNumber}
                        onClick={() => setSelectedInnings(inn.inningsNumber)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          viewedInn?.inningsNumber === inn.inningsNumber
                            ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {inn.battingTeamShort} ({inn.totalRuns}/{inn.wickets})
                      </button>
                    ))}
                  </div>
                )}

                {viewedInn && (
                  <>
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Batting — {viewedInn.battingTeamName}
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="border-b border-slate-800 text-slate-400">
                            <tr>
                              <th className="py-2 text-left">Batter</th>
                              <th className="py-2 text-right">R</th>
                              <th className="py-2 text-right">B</th>
                              <th className="py-2 text-right">4s</th>
                              <th className="py-2 text-right">6s</th>
                              <th className="py-2 text-right">SR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 font-mono-num">
                            {viewedInn.batting.map((bt) => (
                              <tr key={bt.playerId}>
                                <td className="py-2 font-sans">
                                  <span className="font-semibold text-white">{bt.playerName}</span>
                                  <span className="ml-2 text-[10px] text-slate-400">{bt.dismissalText}</span>
                                </td>
                                <td className="py-2 text-right font-bold text-white">{bt.runs}</td>
                                <td className="py-2 text-right text-slate-300">{bt.balls}</td>
                                <td className="py-2 text-right text-sky-400">{bt.fours}</td>
                                <td className="py-2 text-right text-amber-400">{bt.sixes}</td>
                                <td className="py-2 text-right text-slate-300">{bt.strikeRate}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                        Bowling — {viewedInn.bowlingTeamName}
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="border-b border-slate-800 text-slate-400">
                            <tr>
                              <th className="py-2 text-left">Bowler</th>
                              <th className="py-2 text-right">O</th>
                              <th className="py-2 text-right">R</th>
                              <th className="py-2 text-right">W</th>
                              <th className="py-2 text-right">Econ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 font-mono-num">
                            {viewedInn.bowling.map((bw) => (
                              <tr key={bw.playerId}>
                                <td className="py-2 font-sans font-semibold text-white">{bw.playerName}</td>
                                <td className="py-2 text-right text-slate-300">{bw.overs}</td>
                                <td className="py-2 text-right text-slate-300">{bw.runsConceded}</td>
                                <td className="py-2 text-right font-bold text-rose-400">{bw.wickets}</td>
                                <td className="py-2 text-right text-slate-300">{bw.economy}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* QUICK OVER PREDICT */}
            {activeTab === 'predict' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Predict Over {predState?.openForOver ?? '—'} Runs
                    </h3>
                    <p className="text-xs text-slate-400">
                      Locks in ~{predState?.estimatedSecondsUntilLock ?? 0}s · Exact 10 pts · Adjacent 3 pts
                    </p>
                  </div>
                  <Link to="/predictions" className="text-xs font-semibold text-emerald-400 hover:underline">
                    Full Arena →
                  </Link>
                </div>
                {predFeedback && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                    {predFeedback}
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  {['0-5', '6-10', '11+'].map((bucket) => (
                    <button
                      key={bucket}
                      disabled={!user || !predState?.openOverAccepting}
                      onClick={() => handleQuickPredict(bucket)}
                      className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-center hover:border-emerald-400 transition disabled:opacity-50"
                    >
                      <div className="font-mono-num text-xl font-extrabold text-white">{bucket}</div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {predState?.openOverDistribution?.[bucket] || 0} picks
                      </div>
                    </button>
                  ))}
                </div>
                {!user && (
                  <p className="text-xs text-slate-400">
                    <Link to="/login" className="text-emerald-400 font-semibold hover:underline">Sign in</Link> to submit your prediction.
                  </p>
                )}
              </div>
            )}

            {/* FAN CHAT */}
            {activeTab === 'chat' && (
              <div className="flex h-[430px] flex-col">
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 pb-3">
                  {chat.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">No fan messages yet. Say hello!</p>
                  ) : (
                    chat.map((m) => (
                      <div key={m.id} className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-emerald-300">{m.username}</span>
                          <span className="text-slate-500 font-mono-num">
                            {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-slate-100">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                {chatError && (
                  <div className="mb-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
                    {chatError}
                  </div>
                )}
                <form onSubmit={handleSendChat} className="flex gap-2 border-t border-slate-800 pt-3">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    disabled={!user}
                    placeholder={user ? 'Cheer on your team (moderated, max 5/10s)...' : 'Sign in to chat'}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!user || chatSending || !chatText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </form>
              </div>
            )}

            {/* ASK THE MATCH (GROUNDED + VOICE) */}
            {activeTab === 'ask' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {['Who is the top scorer?', 'What is the current run rate?', 'How many runs did the last over produce?', 'Who hit the most sixes?', 'Who will win the next World Cup?'].map((q) => (
                    <button
                      key={q}
                      onClick={() => handleAsk(null, q)}
                      disabled={!user || askLoading}
                      className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-[11px] text-slate-300 hover:border-violet-400 hover:text-white disabled:opacity-50"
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
                    placeholder={user ? 'Ask verified stats about this match...' : 'Sign in to ask AI'}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                  {voice.supported && (
                    <button
                      type="button"
                      onClick={voice.startListening}
                      title="Voice Ask the Match"
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                        voice.listening
                          ? 'border-red-500 bg-red-500/20 text-red-300 animate-pulse'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                      }`}
                    >
                      {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!user || askLoading || !askQuestion.trim()}
                    className="rounded-xl bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400 disabled:opacity-50"
                  >
                    {askLoading ? '...' : 'Ask'}
                  </button>
                </form>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {askHistory.map((item, idx) => (
                    <div key={idx} className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-violet-200">{item.question}</span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono-num text-[10px] text-emerald-300">
                          {item.source}
                        </span>
                      </div>
                      <p className="text-sm text-white">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI SUMMARIES */}
            {activeTab === 'summary' && (
              <div className="space-y-3">
                {summaries.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">
                    Innings summaries and match reviews are automatically generated when an innings or match finishes.
                  </p>
                ) : (
                  summaries.map((s) => (
                    <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                          {s.summaryType}
                        </span>
                        <span className="text-slate-500">{s.source}</span>
                      </div>
                      <h4 className="font-bold text-white">{s.headline}</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{s.summaryText}</p>
                      {s.highlights?.length > 0 && (
                        <ul className="list-disc list-inside text-xs text-slate-400 space-y-1 pt-1">
                          {s.highlights.map((h, i) => <li key={i}>{h}</li>)}
                        </ul>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* VIEWPOINTS */}
            {activeTab === 'viewpoints' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Fan Viewpoint Consensus</h3>
                    <p className="text-xs text-slate-400">
                      {consensus?.totalViewpoints || 0} recorded viewpoints · Avg confidence {consensus?.averageConfidence || 0}%
                    </p>
                  </div>
                  <Link
                    to={`/ai-review?match=${matchKey}`}
                    className="rounded-lg bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-200 ring-1 ring-violet-500/40"
                  >
                    Add Your Viewpoint →
                  </Link>
                </div>
                <div className="space-y-2">
                  {(consensus?.viewpoints || []).map((v) => (
                    <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="font-semibold text-emerald-300">{v.userName} · {v.subjectType}</span>
                        <span className="font-mono-num text-violet-300">Align {v.alignmentScore}/100</span>
                      </div>
                      <p className="text-slate-100">{v.predictedViewpoint}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Live Momentum Chart + Phase Breakdown */}
        <div className="lg:col-span-4 space-y-4">
          {momentumChart && <AiInlineChart chart={momentumChart} height={220} />}

          {currentInn?.phaseBreakdown?.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <BarChart2 className="h-4 w-4 text-emerald-400" /> Phase Breakdown
              </h3>
              <div className="space-y-2">
                {currentInn.phaseBreakdown.map((p) => (
                  <div key={p.phase} className="flex items-center justify-between rounded-xl bg-slate-950/60 px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold text-white">{p.phase}</span>
                      <span className="ml-1.5 text-slate-500">({p.overRange})</span>
                    </div>
                    <div className="font-mono-num text-slate-200">
                      {p.runs}/{p.wickets} <span className="text-emerald-400">RR {p.runRate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/15 to-slate-900 p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-violet-300" /> Compare With Past Matches
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Discuss how this match compares to stored historical results, inspect inline AI charts,
              and log your own viewpoint prediction with historical alignment scoring.
            </p>
            <Link
              to={`/ai-review?match=${matchKey}`}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400"
            >
              Launch AI Review Studio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
