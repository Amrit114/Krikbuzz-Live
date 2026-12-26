import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Clock, Lock, CheckCircle2 } from 'lucide-react';
import { predictionApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

const BUCKETS = [
  { id: '0-5', label: '0–5 Runs', desc: 'Tight bowling / wickets expected', accent: 'from-sky-500/20 to-slate-900 border-sky-500/40' },
  { id: '6-10', label: '6–10 Runs', desc: 'Balanced / normal scoring over', accent: 'from-emerald-500/20 to-slate-900 border-emerald-500/40' },
  { id: '11+', label: '11+ Runs', desc: 'Big hitting / boundary flurry', accent: 'from-amber-500/20 to-slate-900 border-amber-500/40' },
];

export default function PredictionsPage() {
  const { user } = useAuthStore();
  const [state, setState] = useState(null);
  const [mine, setMine] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const s = await predictionApi.state('demo');
      setState(s);
      if (user) {
        const myList = await predictionApi.mine('demo');
        setMine(myList);
      }
    } catch {
      // ignore transient
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [user]);

  const submit = async (bucket) => {
    if (!user || !state) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await predictionApi.submit('demo', {
        bucket,
        innings: state.currentInnings,
        over: state.openForOver,
      });
      setFeedback({ type: 'ok', text: `Locked in ${bucket} runs for Over ${state.openForOver}!` });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: err.friendlyMessage || 'Could not submit prediction' });
    } finally {
      setSubmitting(false);
    }
  };

  const alreadyPicked = state
    ? mine.find((p) => p.innings === state.currentInnings && p.over === state.openForOver)
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-emerald-400" />
            Next-Over Prediction Arena
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            One pick per user per over · Locks atomically when the over starts · Scored using all runs including extras
          </p>
        </div>
        {state && (
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-300 font-mono-num">
            <Clock className="h-3.5 w-3.5" />
            Over {state.openForOver} locks in ~{state.estimatedSecondsUntilLock}s
          </div>
        )}
      </div>

      {!user && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-emerald-200">Sign in to place predictions and climb the live leaderboard.</p>
          <Link
            to="/login"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            Sign in
          </Link>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Selection Cards */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Innings {state?.currentInnings || 1} · Open Prediction Window
            </div>
            <h2 className="text-xl font-bold text-white">
              How many runs in Over {state?.openForOver || 2}?
            </h2>
          </div>
          {alreadyPicked && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
              <CheckCircle2 className="h-3.5 w-3.5" /> Your Pick: {alreadyPicked.bucket}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {BUCKETS.map((b) => {
            const votes = state?.openOverDistribution?.[b.id] || 0;
            const selected = alreadyPicked?.bucket === b.id;
            return (
              <button
                key={b.id}
                disabled={!user || !state?.openOverAccepting || Boolean(alreadyPicked) || submitting}
                onClick={() => submit(b.id)}
                className={`rounded-2xl border bg-gradient-to-br p-5 text-left transition ${b.accent} ${
                  selected ? 'ring-2 ring-emerald-400' : 'hover:scale-[1.01]'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xl font-extrabold text-white">{b.label}</span>
                  {selected && <Lock className="h-4 w-4 text-emerald-400" />}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{b.desc}</p>
                <div className="mt-4 text-[11px] font-mono-num text-slate-400">
                  Community picks: <strong className="text-white">{votes}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scoring Matrix & History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Scoring Matrix</h3>
          <table className="w-full text-center text-xs font-mono-num">
            <thead className="text-slate-400">
              <tr>
                <th className="py-2 text-left">Predicted \ Actual</th>
                <th className="py-2">0–5</th>
                <th className="py-2">6–10</th>
                <th className="py-2">11+</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              <tr>
                <td className="py-2 text-left font-bold">0–5</td>
                <td className="py-2 text-emerald-400 font-bold">10</td>
                <td className="py-2 text-sky-400">3</td>
                <td className="py-2 text-slate-500">0</td>
              </tr>
              <tr>
                <td className="py-2 text-left font-bold">6–10</td>
                <td className="py-2 text-sky-400">3</td>
                <td className="py-2 text-emerald-400 font-bold">10</td>
                <td className="py-2 text-sky-400">3</td>
              </tr>
              <tr>
                <td className="py-2 text-left font-bold">11+</td>
                <td className="py-2 text-slate-500">0</td>
                <td className="py-2 text-sky-400">3</td>
                <td className="py-2 text-emerald-400 font-bold">10</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">My Recent Predictions</h3>
          {mine.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No predictions yet for this match.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {mine.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">Inn {p.innings} · Over {p.over}</span>
                    <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 font-mono-num text-emerald-300">
                      {p.bucket}
                    </span>
                  </div>
                  <div className="font-mono-num text-right">
                    {p.status === 'SCORED' ? (
                      <span className={p.points === 10 ? 'text-emerald-400 font-bold' : p.points === 3 ? 'text-sky-400' : 'text-slate-400'}>
                        Actual {p.actualRuns} → +{p.points} pts
                      </span>
                    ) : (
                      <span className="text-amber-300">{p.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
