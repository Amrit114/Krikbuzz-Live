import React, { useEffect, useState } from 'react';
import { Trophy, Medal, RefreshCw } from 'lucide-react';
import { predictionApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function LeaderboardPage() {
  const { user } = useAuthStore();
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await predictionApi.leaderboard('demo');
      setBoard(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  const top3 = board.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-400" />
            Live Prediction Leaderboard
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Exact bucket = 10 pts · Adjacent bucket = 3 pts · Opposite = 0 pts (auto-refreshes)
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Podium */}
      {top3.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {top3.map((entry, idx) => (
            <div
              key={entry.userId}
              className={`rounded-2xl border p-5 ${
                idx === 0
                  ? 'border-amber-400/50 bg-gradient-to-br from-amber-500/15 to-slate-900'
                  : idx === 1
                  ? 'border-slate-500/40 bg-slate-900/90'
                  : 'border-orange-500/30 bg-slate-900/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300">
                  <Medal className={`h-4 w-4 ${idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-orange-400'}`} />
                  #{entry.rank}
                </span>
                <span className="font-mono-num text-xs text-emerald-400">
                  {entry.accuracyPct}% exact
                </span>
              </div>
              <div className="mt-3 text-lg font-bold text-white">{entry.displayName}</div>
              <div className="mt-1 font-mono-num text-3xl font-extrabold text-amber-300">
                {entry.totalPoints} <span className="text-xs font-medium text-slate-400">pts</span>
              </div>
              <div className="mt-3 flex gap-3 text-[11px] text-slate-400 font-mono-num">
                <span className="text-emerald-400">{entry.exactHits} exact</span>
                <span className="text-sky-400">{entry.adjacentHits} adj</span>
                <span>{entry.misses} miss</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        {loading && board.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading rankings...</div>
        ) : board.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No predictions scored yet. Place a call on the Predictions page!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Rank</th>
                  <th className="px-5 py-3">Fan</th>
                  <th className="px-5 py-3 text-right">Points</th>
                  <th className="px-5 py-3 text-right">Calls</th>
                  <th className="px-5 py-3 text-right">Exact</th>
                  <th className="px-5 py-3 text-right">Adjacent</th>
                  <th className="px-5 py-3 text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {board.map((row) => {
                  const isMe = user && Number(user.id) === Number(row.userId);
                  return (
                    <tr
                      key={row.userId}
                      className={isMe ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'}
                    >
                      <td className="px-5 py-3.5 font-mono-num font-bold text-slate-300">#{row.rank}</td>
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {row.displayName} {isMe && <span className="ml-1 text-[10px] text-emerald-400">(You)</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-num font-bold text-amber-300">
                        {row.totalPoints}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-num text-slate-300">
                        {row.predictionsCount}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-num text-emerald-400">
                        {row.exactHits}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-num text-sky-400">
                        {row.adjacentHits}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-num text-slate-300">
                        {row.accuracyPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
