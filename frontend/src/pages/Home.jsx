import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  History,
  LineChart,
  MessageSquare,
  Radio,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { matchApi, aiApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import Scoreboard from '../components/match/Scoreboard';
import LiveMatchCard from '../components/match/LiveMatchCard';
import StatisticsCard from '../components/ui/StatisticsCard';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { saveSnapshot, loadSnapshot } from '../utils/offlineCache';
import { formatBallSymbol } from '../utils/cricketFormat';
import { useMatchEffects } from '../motion/useMatchEffects';
import EffectsStage from '../motion/EffectsStage';
import SinceYouLeftBanner from '../motion/effects/SinceYouLeftBanner';
import { usePreferencesStore } from '../store/preferencesStore';
import StadiumHeroBanner from '../components/animations/StadiumHeroBanner';

export default function Home() {
  const [matches, setMatches] = useState([]);
  const [heroScorecard, setHeroScorecard] = useState(null);
  const [history, setHistory] = useState([]);
  const [wsStatus, setWsStatus] = useState('connecting');
  const [loading, setLoading] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [error, setError] = useState('');
  const effectsLevel = usePreferencesStore((s) => s.effectsLevel);
  const effects = useMatchEffects();
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (effectsLevel !== 'full' || reduced) {
      setParallaxY(0);
      return;
    }
    const onScroll = () => {
      const y = Math.min(28, window.scrollY * 0.06);
      setParallaxY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [effectsLevel]);

  const loadData = async () => {
    setError('');
    try {
      const [allMatches, sc, hist] = await Promise.all([
        matchApi.list(),
        matchApi.scorecard('demo').catch(() => null),
        aiApi.historyMatches().catch(() => []),
      ]);
      setMatches(allMatches);
      setHistory(hist);
      if (sc) {
        setHeroScorecard(sc);
        saveSnapshot('scorecard_demo', sc);
      }
      saveSnapshot('history_matches', hist);
      setOfflineFallback(false);
      return sc;
    } catch (err) {
      const cachedSc = await loadSnapshot('scorecard_demo');
      const cachedHist = await loadSnapshot('history_matches');
      if (cachedSc?.data || cachedHist?.data) {
        if (cachedSc?.data) {
          setHeroScorecard(cachedSc.data);
          setLastSyncedAt(cachedSc.savedAt || null);
        }
        if (cachedHist?.data) setHistory(cachedHist.data);
        setOfflineFallback(true);
      } else {
        setError(err.friendlyMessage || 'Could not reach the Krikbuzz Live backend.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let socket = null;
    let active = true;

    loadData().then((sc) => {
      if (!active || !sc) return;
      effects.resetForStream(sc.latestSequenceNo || 0);
      socket = new MatchSocketClient('demo', {
        initialSeq: sc.latestSequenceNo || 0,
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
            setHeroScorecard((prev) => {
              if (!prev) return prev;
              if (evSeq <= (prev.latestSequenceNo || 0)) return prev;
              const updated = [...prev.innings];
              const idx = updated.findIndex((i) => i.inningsNumber === ev.innings);
              const symbol = formatBallSymbol(ev);
              if (idx >= 0) {
                const inn = updated[idx];
                updated[idx] = {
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
                latestSequenceNo: Math.max(prev.latestSequenceNo || 0, evSeq),
                strikerName: ev.strikerName || prev.strikerName,
                nonStrikerName: ev.nonStrikerName || prev.nonStrikerName,
                bowlerName: ev.bowlerName || prev.bowlerName,
                innings: updated,
              };
            });
            effects.handleBallEvent(ev);
          }
        },
      });
      socket.connect();
    });

    return () => {
      active = false;
      effects.dismissEffect();
      socket?.disconnect();
    };
  }, []);

  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m) => m.status === 'SCHEDULED');
  const currentInn = heroScorecard?.innings?.[heroScorecard.innings.length - 1];

  // Derived real stats only (zero invented numbers)
  const completedCount = history.length;
  const highestOverRuns = currentInn?.overSummaries?.reduce(
    (max, o) => Math.max(max, o.runs),
    0
  );

  const quickActions = [
    { to: '/matches/demo', label: 'Match Centre', desc: 'Live ball feed & scorecard', icon: Radio, accent: 'text-[#FF5263]' },
    { to: '/predictions', label: 'Predictions', desc: 'Next-over 10/3/0 arena', icon: BarChart3, accent: 'text-[#B6F23A]' },
    { to: '/chat', label: 'Community Chat', desc: 'Moderated live room', icon: MessageSquare, accent: 'text-[#35D0A0]' },
    { to: '/analytics', label: 'Analytics', desc: 'Worm & run-rate charts', icon: LineChart, accent: 'text-[#FFB84D]' },
    { to: '/ai-review', label: 'AI Analyst', desc: 'History chat & viewpoints', icon: Bot, accent: 'text-[#B6F23A]' },
    { to: '/leaderboard', label: 'Leaderboard', desc: 'Top prediction rankings', icon: Trophy, accent: 'text-[#F5C451]' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
      <EffectsStage
        activeEffect={effects.activeEffect}
        inningsBreak={effects.inningsBreak}
        announcement={effects.announcement}
        onSkip={effects.dismissEffect}
        onDismissInningsBreak={effects.dismissInningsBreak}
      />
      <SinceYouLeftBanner
        summary={effects.sinceYouLeft}
        onDismiss={effects.dismissSinceYouLeft}
      />
      {/* Broadcast Stadium Hero with gentle scroll parallax */}
      <div style={{ transform: parallaxY ? `translate3d(0, ${parallaxY}px, 0)` : undefined }}>
      <StadiumHeroBanner>
        <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#35D0A0]">
          Broadcast Command Centre · Multi-Theme PWA
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-3xl">
          Live Cricket &amp; AI Match Intelligence
        </h1>
        <p className="mt-1.5 max-w-xl text-xs text-[#98A3B3] leading-relaxed sm:text-sm">
          Real-time ball-by-ball streaming, over predictions, moderated fan rooms, Cricket Arena multiplayer, and verified AI analytics.
        </p>
        <div className="mt-5">
          <Link
            to="/matches/demo"
            className="inline-flex items-center gap-2 rounded-lg bg-[#B6F23A] px-5 py-2.5 text-sm font-bold text-[#080B12] hover:opacity-90 transition"
          >
            <Radio className="h-4 w-4" /> Watch Live Match Centre
          </Link>
        </div>
      </StadiumHeroBanner>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {/* Featured Live Match */}
      {loading ? (
        <LoadingState rows={3} />
      ) : (
        heroScorecard && (
          <Scoreboard
            scorecard={heroScorecard}
            wsStatus={wsStatus}
            offlineMode={offlineFallback}
            lastSyncedAt={lastSyncedAt}
            scoreboardEvent={effects.activeEffect}
            actions={
              <Link
                to="/matches/demo"
                className="inline-flex items-center gap-1 rounded-md border border-[#223044] bg-[#151E2B] px-2.5 py-1 text-[11px] font-semibold text-[#B6F23A] hover:border-[#B6F23A]/50"
              >
                Full Centre <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
        )
      )}

      {/* Trending Real Match Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatisticsCard
          label="Active Live Matches"
          value={liveMatches.length}
          subtext="Streaming real-time"
          icon={Radio}
          accent="wicket"
        />
        <StatisticsCard
          label="Live Run Rate"
          value={currentInn ? currentInn.runRate : '—'}
          subtext={currentInn ? `${currentInn.battingTeamShort} · ${currentInn.overs} ov` : 'Awaiting match'}
          icon={Activity}
          accent="lime"
        />
        <StatisticsCard
          label="Peak Live Over"
          value={highestOverRuns ? `${highestOverRuns} runs` : '—'}
          subtext="Highest over in current innings"
          icon={Trophy}
          accent="gold"
        />
        <StatisticsCard
          label="Archived Matches"
          value={completedCount}
          subtext="Ready for AI history review"
          icon={History}
          accent="mint"
        />
      </section>

      {/* Quick Navigation Matrix */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#F5F7FA]">Quick Navigation</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="group flex items-center gap-3.5 rounded-xl border border-[#223044] bg-[#151E2B] p-4 transition hover:border-[#B6F23A]/45"
            >
              <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#101722] ${a.accent}`}>
                <a.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[#F5F7FA] group-hover:text-[#B6F23A] transition">
                  {a.label}
                </div>
                <div className="truncate text-xs text-[#687386]">{a.desc}</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#687386] group-hover:text-[#B6F23A] transition" />
            </Link>
          ))}
        </div>
      </section>

      {/* Live & Upcoming Fixtures */}
      {(liveMatches.length > 0 || upcomingMatches.length > 0) && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#F5F7FA]">
              Live &amp; Upcoming Fixtures
            </h2>
            <Link to="/live" className="text-xs font-semibold text-[#B6F23A] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[...liveMatches, ...upcomingMatches].map((m) => (
              <LiveMatchCard key={m.id} match={m} />
            ))}
          </div>
        </section>
      )}

      {/* Recent Results & AI Insights */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#F5F7FA]">
              Recent Results &amp; AI Match Insights
            </h2>
            <p className="text-xs text-[#687386]">
              Completed matches stored in PostgreSQL with grounded post-match reviews.
            </p>
          </div>
          <Link to="/history" className="text-xs font-semibold text-[#35D0A0] hover:underline">
            Full archive →
          </Link>
        </div>

        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No archived matches yet"
            description="Completed matches and admin-imported records will appear here with grounded AI reviews."
          />
        ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {history.slice(0, 3).map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-xl border border-[#223044] bg-[#151E2B] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#35D0A0]/45"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="rounded bg-[#35D0A0]/12 px-2 py-0.5 font-bold uppercase text-[#35D0A0]">
                    {m.matchType} · Final
                  </span>
                  <span className="text-[#687386]">{m.venue?.split(',')[0]}</span>
                </div>
                <h3 className="text-sm font-bold text-[#F5F7FA]">{m.title}</h3>
                <div className="rounded-lg bg-[#101722] px-3 py-2 font-mono-num text-xs text-[#F5F7FA] space-y-0.5">
                  <div>{m.innings1Score}</div>
                  <div className="text-[#98A3B3]">{m.innings2Score}</div>
                </div>
                <p className="text-xs font-semibold text-[#B6F23A]">{m.reviewHeadline}</p>
                <p className="line-clamp-2 text-xs text-[#98A3B3] leading-relaxed">
                  {m.reviewExcerpt}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#1B2534] pt-3 text-[11px]">
                <span className="truncate text-[#687386]">Top: {m.topBatter}</span>
                <Link
                  to={`/ai-review?match=${m.slug || m.id}`}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#35D0A0] hover:underline"
                >
                  <Sparkles className="h-3 w-3" /> Analyze
                </Link>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}
