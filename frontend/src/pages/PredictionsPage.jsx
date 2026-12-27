import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Flame, RefreshCw } from 'lucide-react';
import { predictionApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import PageHeader from '../components/ui/PageHeader';
import PredictionCard from '../components/features/PredictionCard';
import ErrorState from '../components/ui/ErrorState';
import { RollingNumber } from '../components/animations/CricketAnimations';
import { computePredictionStreak } from '../motion/tokens';
import { playSound } from '../motion/soundEngine';

const BUCKETS = [
  { id: '0-5', label: '0–5 Runs', desc: 'Disciplined bowling or wicket expected' },
  { id: '6-10', label: '6–10 Runs', desc: 'Steady rotation and one boundary' },
  { id: '11+', label: '11+ Runs', desc: 'Attacking over with big hits' },
];

export default function PredictionsPage() {
  const { user } = useAuthStore();
  const [state, setState] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [mine, setMine] = useState([]);
  const [selectedOver, setSelectedOver] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const s = await predictionApi.state('demo');
      setState(s);
      setCountdown(Math.max(0, Number(s.estimatedSecondsUntilLock ?? 0)));
      setSelectedOver((prev) => prev || String(s.openForOver));
      setError('');
      if (user) {
        const myList = await predictionApi.mine('demo');
        setMine(myList);
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load prediction window.');
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [user]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const targetOver = Number(selectedOver) || state?.openForOver || 1;
  const overOptions = state
    ? [state.openForOver, state.openForOver + 1, state.openForOver + 2].filter((o) => o <= 20)
    : [];

  const submit = async (bucket) => {
    if (!user || !state) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await predictionApi.submit('demo', {
        bucket,
        innings: state.currentInnings,
        over: targetOver,
      });
      playSound('LOCK');
      setFeedback({ ok: true, text: `Prediction saved: ${bucket} runs for Over ${targetOver}.` });
      await load();
    } catch (err) {
      setFeedback({ ok: false, text: err.friendlyMessage || 'Could not submit prediction.' });
    } finally {
      setSubmitting(false);
    }
  };

  const pickedForTarget = state
    ? mine.find((p) => p.innings === state.currentInnings && p.over === targetOver)
    : null;

  const totalVotes = Object.values(state?.openOverDistribution || {}).reduce((s, n) => s + n, 0);
  const streak = computePredictionStreak(mine);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Compete · M4"
        title="Over Prediction Arena"
        description="Predict total runs scored (including extras) before the over begins. Atomic DB locking prevents late submissions."
        actions={
          <>
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#F6C453]/45 bg-[#F6C453]/12 px-3 py-2 font-mono-num text-xs font-bold text-[#F6C453]">
                <Flame className="h-3.5 w-3.5" /> {streak} streak
              </span>
            )}
            {state && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB84D]/40 bg-[#FFB84D]/10 px-3 py-2 font-mono-num text-xs font-semibold text-[#FFB84D]">
                <Clock className="h-3.5 w-3.5" />
                Over {state.openForOver} locks in ~{countdown}s
              </span>
            )}
            <button
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B6F23A]/35 bg-[#B6F23A]/8 p-4">
          <p className="text-xs font-medium text-[#F5F7FA]">
            Sign in to submit predictions and earn points on the live leaderboard.
          </p>
          <Link to="/login" className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12]">
            Sign in
          </Link>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? 'border-[#35D0A0]/40 bg-[#35D0A0]/10 text-[#35D0A0]'
              : 'border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FF5263]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Prediction Controls */}
      <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#687386]">
              Innings {state?.currentInnings || 1} · Open Window
            </span>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#F5F7FA]">
              Select your bucket for Over {targetOver}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {overOptions.map((ov) => (
              <button
                key={ov}
                type="button"
                onClick={() => setSelectedOver(String(ov))}
                className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold transition ${
                  targetOver === ov
                    ? 'bg-[#B6F23A] text-[#080B12]'
                    : 'border border-[#223044] bg-[#101722] text-[#98A3B3] hover:text-[#F5F7FA]'
                }`}
              >
                Over {ov}
              </button>
            ))}
            {pickedForTarget && (
              <span className="animate-lock-close inline-flex items-center gap-1 rounded-lg bg-[#35D0A0]/15 px-3 py-1.5 text-xs font-bold text-[#35D0A0]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Locked: {pickedForTarget.bucket}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {BUCKETS.map((b) => (
            <PredictionCard
              key={b.id}
              bucket={b.id}
              label={b.label}
              description={b.desc}
              votes={targetOver === state?.openForOver ? state?.openOverDistribution?.[b.id] || 0 : 0}
              totalVotes={targetOver === state?.openForOver ? totalVotes : 0}
              selected={pickedForTarget?.bucket === b.id}
              disabled={!user || !state?.openOverAccepting || Boolean(pickedForTarget) || submitting}
              onSelect={submit}
            />
          ))}
        </div>
      </section>

      {/* Matrix + History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#F5F7FA]">Scoring Matrix</h3>
          <p className="text-xs text-[#687386]">Exact bucket = 10 pts · Adjacent = 3 pts · Opposite = 0 pts</p>
          <table className="w-full text-center font-mono-num text-xs">
            <thead className="border-b border-[#223044] text-[#687386]">
              <tr>
                <th className="py-2 text-left">Predicted \ Actual</th>
                <th className="py-2">0–5</th>
                <th className="py-2">6–10</th>
                <th className="py-2">11+</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B2534] text-[#F5F7FA]">
              <tr>
                <td className="py-2.5 text-left font-bold">0–5</td>
                <td className="py-2.5 font-bold text-[#B6F23A]">10</td>
                <td className="py-2.5 text-[#FFB84D]">3</td>
                <td className="py-2.5 text-[#687386]">0</td>
              </tr>
              <tr>
                <td className="py-2.5 text-left font-bold">6–10</td>
                <td className="py-2.5 text-[#FFB84D]">3</td>
                <td className="py-2.5 font-bold text-[#B6F23A]">10</td>
                <td className="py-2.5 text-[#FFB84D]">3</td>
              </tr>
              <tr>
                <td className="py-2.5 text-left font-bold">11+</td>
                <td className="py-2.5 text-[#687386]">0</td>
                <td className="py-2.5 text-[#FFB84D]">3</td>
                <td className="py-2.5 font-bold text-[#B6F23A]">10</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#F5F7FA]">My Prediction History</h3>
          {mine.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#687386]">No predictions submitted for this match yet.</p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {mine.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-[#223044] bg-[#101722] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#F5F7FA]">Inn {p.innings} · Over {p.over}</span>
                    <span className="ml-2 rounded bg-[#1B2635] px-2 py-0.5 font-mono-num text-[#B6F23A]">
                      {p.bucket}
                    </span>
                  </div>
                  <div className="font-mono-num text-right">
                    {p.status === 'SCORED' ? (
                      <span
                        className={
                          p.points === 10
                            ? 'font-bold text-[#B6F23A]'
                            : p.points === 3
                            ? 'font-semibold text-[#FFB84D]'
                            : 'text-[#687386]'
                        }
                      >
                        Actual {p.actualRuns} → +<RollingNumber value={p.points} duration={500} /> pts
                      </span>
                    ) : (
                      <span className="text-[#FFB84D]">{p.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
