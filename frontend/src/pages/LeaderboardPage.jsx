import React, { useEffect, useRef, useState } from 'react';
import { Medal, RefreshCw } from 'lucide-react';
import { predictionApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import { useAuthStore } from '../store/authStore';
import PageHeader from '../components/ui/PageHeader';
import LeaderboardTable from '../components/features/LeaderboardTable';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import { RollingNumber } from '../components/animations/CricketAnimations';

function initials(name = 'F') {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
}

export default function LeaderboardPage() {
  const { user } = useAuthStore();
  const [board, setBoard] = useState([]);
  const [prevRanks, setPrevRanks] = useState({});
  const lastRanksRef = useRef({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await predictionApi.leaderboard('demo');
      setPrevRanks({ ...lastRanksRef.current });
      const nextMap = {};
      data.forEach((r) => {
        nextMap[r.userId] = r.rank;
      });
      lastRanksRef.current = nextMap;
      setBoard(data);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    const socket = new MatchSocketClient('demo', {
      onEvent: (ev) => {
        if (ev.type === 'leaderboard_updated' || ev.type === 'prediction_scored') {
          load();
        }
      },
    });
    socket.connect();
    return () => {
      clearInterval(id);
      socket.disconnect();
    };
  }, []);

  const top3 = board.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Compete · Live Rankings"
        title="Prediction Leaderboard"
        description="Live standings for the demo match based on exact (10), adjacent (3), and miss (0) over-runs scoring. Auto-refreshes every 10s."
        actions={
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA] hover:border-[#B6F23A]/50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-3">
          {top3.map((entry, idx) => {
            const isMe = user && Number(user.id) === Number(entry.userId);
            return (
            <div
              key={entry.userId}
              className={`rounded-xl border bg-[#151E2B] p-5 transition ${
                isMe
                  ? 'border-[#B6F23A] ring-1 ring-inset ring-[#B6F23A]/45'
                  : idx === 0
                  ? 'border-[#F5C451]/60'
                  : 'border-[#223044]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C451]">
                  <Medal className="h-4 w-4" /> Rank #{entry.rank}
                  {idx === 0 && (
                    <img src="/images/trophy.png" alt="" className="h-4 w-4 object-contain" />
                  )}
                  {isMe && (
                    <span className="ml-1 rounded bg-[#B6F23A]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#B6F23A]">
                      YOU
                    </span>
                  )}
                </span>
                <span className="font-mono-num text-xs font-semibold text-[#35D0A0]">
                  {entry.accuracyPct}% exact
                </span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#223044] bg-[#1B2635] text-sm font-bold text-[#F5F7FA]">
                  {initials(entry.displayName)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold text-[#F5F7FA]">{entry.displayName}</div>
                  <div className="font-mono-num text-xs text-[#687386]">
                    {entry.predictionsCount} calls
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between border-t border-[#1B2534] pt-3">
                <span className="font-mono-num text-3xl font-extrabold text-[#F5C451]">
                  <RollingNumber value={entry.totalPoints} duration={500} />
                  <span className="ml-1 text-xs font-medium text-[#687386]">pts</span>
                </span>
                <div className="flex gap-2.5 font-mono-num text-[11px]">
                  <span className="text-[#35D0A0]">{entry.exactHits}E</span>
                  <span className="text-[#FFB84D]">{entry.adjacentHits}A</span>
                  <span className="text-[#687386]">{entry.misses}M</span>
                </div>
              </div>
            </div>
            );
          })}
        </section>
      )}

      {loading ? (
        <LoadingState variant="table" rows={5} />
      ) : (
        <LeaderboardTable rows={board} currentUserId={user?.id} prevRanks={prevRanks} />
      )}
    </div>
  );
}
