import React, { useEffect, useState } from 'react';
import { Award, Compass, Database, Trophy, User } from 'lucide-react';
import { authApi, aiApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { listSnapshotKeys } from '../utils/offlineCache';

export default function ProfilePage() {
  const { user } = useAuthStore();
  const [predictions, setPredictions] = useState([]);
  const [viewpoints, setViewpoints] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [position, setPosition] = useState(null);
  const [offlineKeys, setOfflineKeys] = useState([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      authApi.myPredictions().catch(() => []),
      aiApi.myViewpoints().catch(() => []),
      authApi.myAchievements().catch(() => []),
      authApi.myLeaderboardPosition('demo').catch(() => null),
      listSnapshotKeys(),
    ]).then(([preds, vps, achs, pos, keys]) => {
      setPredictions(preds);
      setViewpoints(vps);
      setAchievements(achs);
      setPosition(pos?.ranked ? pos.position : null);
      setOfflineKeys(keys);
    });
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-300">
        Please log in to view your profile, predictions, viewpoints, and achievements.
      </div>
    );
  }

  const totalPoints = predictions.reduce((s, p) => s + (p.points || 0), 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-300 ring-1 ring-emerald-500/40">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{user.displayName || user.name}</h1>
            <p className="text-xs text-slate-400">{user.email}</p>
            <span className="mt-1 inline-block rounded bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300">
              {user.role}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="font-mono-num text-2xl font-extrabold text-amber-300">{totalPoints}</div>
            <div className="text-[11px] text-slate-400">Pred. Pts</div>
          </div>
          <div>
            <div className="font-mono-num text-2xl font-extrabold text-emerald-400">
              {position ? `#${position.rank}` : '—'}
            </div>
            <div className="text-[11px] text-slate-400">Demo Rank</div>
          </div>
          <div>
            <div className="font-mono-num text-2xl font-extrabold text-violet-300">{viewpoints.length}</div>
            <div className="text-[11px] text-slate-400">Viewpoints</div>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-400" /> Unlocked Achievements
        </h2>
        {achievements.length === 0 ? (
          <p className="text-xs text-slate-400">Make a prediction, chat with the AI Review Assistant, or log a viewpoint to unlock badges.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {achievements.map((a) => (
              <div key={a.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                <div className="text-sm font-bold text-amber-200">{a.title}</div>
                <p className="mt-1 text-[11px] text-slate-300">{a.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Viewpoint Predictions */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Compass className="h-4 w-4 text-violet-400" /> My Match Viewpoint Predictions
        </h2>
        {viewpoints.length === 0 ? (
          <p className="text-xs text-slate-400">No viewpoints logged yet. Visit the AI Review &amp; History Studio to record your viewpoint!</p>
        ) : (
          <div className="space-y-2.5">
            {viewpoints.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white">
                    {v.matchTitle} · <span className="text-violet-300">{v.subjectType}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono-num">
                    <span className="text-emerald-300">Alignment {v.alignmentScore}/100</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">{v.outcomeStatus}</span>
                  </div>
                </div>
                <p className="text-sm font-medium text-slate-100">{v.predictedViewpoint}</p>
                <p className="text-xs text-slate-400">{v.aiHistoricalAssessment}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Over Predictions + Offline Cache */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Trophy className="h-4 w-4 text-emerald-400" /> Over Prediction History
          </h2>
          {predictions.length === 0 ? (
            <p className="text-xs text-slate-400">No over predictions submitted yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {predictions.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2 text-xs">
                  <span>Inn {p.innings} · Over {p.over} · <strong>{p.bucket}</strong></span>
                  <span className="font-mono-num text-emerald-300">
                    {p.status === 'SCORED' ? `${p.actualRuns} runs (+${p.points})` : p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-400" /> PWA Offline Cache
          </h2>
          <p className="text-xs text-slate-400">
            Scorecards and historical matches stored locally in IndexedDB remain viewable if you lose connectivity.
          </p>
          <div className="flex flex-wrap gap-2">
            {offlineKeys.length === 0 ? (
              <span className="text-xs text-slate-500">No snapshots cached yet.</span>
            ) : (
              offlineKeys.map((k) => (
                <span key={String(k)} className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono-num text-[11px] text-sky-300">
                  {String(k)}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
