import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  MessageSquare,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  History,
} from 'lucide-react';
import { matchApi, aiApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import BallBadge from '../components/common/BallBadge';
import { saveSnapshot, loadSnapshot } from '../utils/offlineCache';

export default function Home() {
  const [matches, setMatches] = useState([]);
  const [heroScorecard, setHeroScorecard] = useState(null);
  const [history, setHistory] = useState([]);
  const [wsStatus, setWsStatus] = useState('connecting');
  const [loading, setLoading] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);

  useEffect(() => {
    let socket = null;
    let active = true;

    async function load() {
      try {
        const [allMatches, sc, hist] = await Promise.all([
          matchApi.list(),
          matchApi.scorecard('demo').catch(() => null),
          aiApi.historyMatches().catch(() => []),
        ]);
        if (!active) return;
        setMatches(allMatches);
        setHistory(hist);
        if (sc) {
          setHeroScorecard(sc);
          saveSnapshot('scorecard_demo', sc);
        }
        saveSnapshot('history_matches', hist);
        setOfflineFallback(false);

        if (sc) {
          socket = new MatchSocketClient('demo', {
            initialSeq: sc.latestSequenceNo || 0,
            onStatus: setWsStatus,
            onEvent: (ev) => {
              if (ev.type === 'ball') {
                setHeroScorecard((prev) => {
                  if (!prev) return prev;
                  const updatedInnings = [...prev.innings];
                  const idx = updatedInnings.findIndex((i) => i.inningsNumber === ev.innings);
                  const symbol = ev.wicket
                    ? 'W'
                    : ev.extraType === 'WIDE'
                    ? 'Wd'
                    : ev.extraType === 'NO_BALL'
                    ? (ev.batterRuns > 0 ? `${ev.batterRuns}+Nb` : 'Nb')
                    : String(ev.runs);
                  if (idx >= 0) {
                    const inn = updatedInnings[idx];
                    updatedInnings[idx] = {
                      ...inn,
                      totalRuns: ev.totalRuns,
                      wickets: ev.wickets,
                      legalBalls: ev.legalBalls,
                      overs: ev.overs,
                      runRate: ev.runRate,
                      recentDeliveries: [...(inn.recentDeliveries || []).slice(-11), symbol],
                    };
                  }
                  return {
                    ...prev,
                    latestSequenceNo: Math.max(prev.latestSequenceNo || 0, ev.seq || 0),
                    strikerName: ev.strikerName || prev.strikerName,
                    bowlerName: ev.bowlerName || prev.bowlerName,
                    innings: updatedInnings,
                  };
                });
              }
            },
          });
          socket.connect();
        }
      } catch {
        const cachedSc = await loadSnapshot('scorecard_demo');
        const cachedHist = await loadSnapshot('history_matches');
        if (active) {
          if (cachedSc?.data) setHeroScorecard(cachedSc.data);
          if (cachedHist?.data) setHistory(cachedHist.data);
          setOfflineFallback(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, []);

  const currentInn = heroScorecard?.innings?.[heroScorecard.innings.length - 1];
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m) => m.status === 'SCHEDULED');

  const capabilities = [
    {
      title: 'Sub-Second WebSocket Feed',
      desc: 'Synchronized sequence-based replay-to-live handoff recovers missed balls cleanly on reconnect.',
      icon: Radio,
      color: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      title: 'AI Review & Match History',
      desc: 'Persistent multi-turn cricket review chat grounded in stored matches with inline charts.',
      icon: Sparkles,
      color: 'text-violet-400 bg-violet-500/10',
    },
    {
      title: 'Viewpoint & Over Predictions',
      desc: 'Predict next-over runs (10/3/0 pts) and record match viewpoints scored against history.',
      icon: BarChart3,
      color: 'text-amber-400 bg-amber-500/10',
    },
    {
      title: 'Moderated Fan Chat',
      desc: '5-msgs/10s sliding-window rate limiting plus deterministic & LLM fail-closed moderation.',
      icon: MessageSquare,
      color: 'text-sky-400 bg-sky-500/10',
    },
    {
      title: 'Zero-Hallucination AI Q&A',
      desc: 'Ask the Match executes trusted PostgreSQL queries only — never invents cricket statistics.',
      icon: Bot,
      color: 'text-teal-400 bg-teal-500/10',
    },
    {
      title: 'Offline PWA Scorecard',
      desc: 'Service worker + IndexedDB cache keep scorecards and match history readable offline.',
      icon: ShieldCheck,
      color: 'text-rose-400 bg-rose-500/10',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      {/* Live Broadcast Hero */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900/95 to-emerald-950/30 p-7 sm:p-9 shadow-2xl">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot" />
              Real-Time Cricket Intelligence Platform
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
              Every ball live. Every review grounded in{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                match history.
              </span>
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-slate-300 leading-relaxed">
              Watch synchronized ball-by-ball action with zero refresh, compete in over predictions,
              chat safely with fans, ask verified match stats, and explore previous matches inside
              our persistent <strong className="text-white">AI Cricket Review &amp; Viewpoint Studio</strong>.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/matches/demo"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20"
            >
              <Radio className="h-4 w-4" />
              Open Live Match Centre
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ai-review"
              className="inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/15 px-5 py-3 text-sm font-semibold text-violet-200 hover:bg-violet-500/25 transition"
            >
              <Sparkles className="h-4 w-4" />
              AI Review &amp; History Chat
            </Link>
          </div>
        </div>

        {/* Live Demo Match Card */}
        <div className="lg:col-span-5 rounded-3xl border border-emerald-500/30 bg-slate-900/90 p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-red-400 ring-1 ring-red-500/40">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-live-dot" />
                  LIVE DEMO
                </span>
                {offlineFallback && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Cached Offline
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">
                WS: <span className={wsStatus === 'live' ? 'text-emerald-400' : 'text-amber-300'}>{wsStatus}</span>
                {heroScorecard?.latestSequenceNo ? ` · #${heroScorecard.latestSequenceNo}` : ''}
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-400">Connecting to live match...</div>
            ) : heroScorecard && currentInn ? (
              <div className="space-y-4">
                <p className="text-xs font-medium text-slate-400">{heroScorecard.venue}</p>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      {currentInn.battingTeamName} · Inn {currentInn.inningsNumber}
                    </div>
                    <div className="mt-1 font-mono-num text-4xl font-extrabold text-white">
                      {currentInn.totalRuns}/{currentInn.wickets}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-300">
                      {currentInn.overs} overs · RR {currentInn.runRate}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-300">
                      vs {currentInn.bowlingTeamShort}
                    </div>
                    {currentInn.targetRuns && (
                      <div className="mt-1 font-mono-num text-xs text-amber-300">
                        Target {currentInn.targetRuns}
                      </div>
                    )}
                    <div className="mt-2 text-[11px] text-slate-400">
                      {heroScorecard.matchType} Match
                    </div>
                  </div>
                </div>

                {/* Recent Balls */}
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent Deliveries
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(currentInn.recentDeliveries || []).slice(-8).map((sym, idx) => (
                      <BallBadge key={`${idx}-${sym}`} symbol={sym} size="sm" />
                    ))}
                  </div>
                </div>

                {/* Estimated win prob */}
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-400">
                    <span>{heroScorecard.team1Short} {heroScorecard.estimatedWinProbTeam1}%</span>
                    <span className="text-[10px] uppercase tracking-wider">Est. Win Prob</span>
                    <span>{heroScorecard.team2Short} {heroScorecard.estimatedWinProbTeam2}%</span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="bg-emerald-500 transition-all duration-500"
                      style={{ width: `${heroScorecard.estimatedWinProbTeam1}%` }}
                    />
                    <div
                      className="bg-amber-400 transition-all duration-500"
                      style={{ width: `${heroScorecard.estimatedWinProbTeam2}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-sm text-slate-400">
                Start the Spring Boot backend to see the always-live demo match stream here.
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
            <Link
              to="/predictions"
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
            >
              <Trophy className="h-3.5 w-3.5" /> Predict next over
            </Link>
            <Link
              to="/matches/demo"
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
            >
              Full Scoreboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Previous Matches & AI Reviews Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="h-5 w-5 text-violet-400" />
              Previous Match History &amp; AI Reviews
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Stored completed matches ready for AI review conversations and viewpoint predictions.
            </p>
          </div>
          <Link
            to="/ai-review"
            className="text-xs font-semibold text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
          >
            Open AI Review Studio <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {history.length === 0 ? (
            <div className="md:col-span-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
              Historical matches will appear here once the backend seeds completed games.
            </div>
          ) : (
            history.slice(0, 3).map((m) => (
              <Link
                key={m.id}
                to={`/ai-review?match=${m.slug || m.id}`}
                className="group rounded-2xl border border-slate-800 bg-slate-900/75 p-5 hover:border-violet-500/40 transition flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-300">
                      {m.matchType} · COMPLETED
                    </span>
                    <span className="text-slate-500">{m.venue?.split(',')[0]}</span>
                  </div>
                  <h3 className="font-bold text-white group-hover:text-violet-300 transition">
                    {m.title}
                  </h3>
                  <div className="space-y-1 font-mono-num text-xs text-slate-300">
                    <div>{m.innings1Score}</div>
                    <div>{m.innings2Score}</div>
                  </div>
                  <p className="text-xs font-medium text-emerald-400">{m.resultSummary}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate max-w-[180px]">Top: {m.topBatter}</span>
                  <span className="font-semibold text-violet-300 inline-flex items-center gap-1">
                    Review <Sparkles className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Platform Features Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-400" />
          Platform Engineering Highlights
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.color}`}>
                <c.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-white">{c.title}</h3>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live & Upcoming List */}
      {(liveMatches.length > 0 || upcomingMatches.length > 0) && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">All Active &amp; Upcoming Fixtures</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {[...liveMatches, ...upcomingMatches].map((m) => (
              <Link
                key={m.id}
                to={`/matches/${m.slug || m.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-5 py-4 hover:border-emerald-500/40 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        m.status === 'LIVE'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {m.status}
                    </span>
                    <span className="text-xs text-slate-400">{m.matchType}</span>
                  </div>
                  <div className="mt-1 font-semibold text-white">{m.title}</div>
                  <div className="text-xs text-slate-400">{m.venue}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
