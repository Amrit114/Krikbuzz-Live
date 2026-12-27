import React from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowUp, Trophy } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import { RollingNumber } from '../animations/CricketAnimations';
import { SPRINGS } from '../../motion/tokens';

function initials(name = 'F') {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function LeaderboardTable({ rows = [], currentUserId, prevRanks = {} }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title="No scored predictions yet"
        description="Submit a next-over prediction to enter the live rankings."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#223044] bg-[#151E2B]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#223044] bg-[#101722] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#687386]">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Fan</th>
              <th className="px-4 py-3 text-right">Points</th>
              <th className="px-4 py-3 text-right">Calls</th>
              <th className="px-4 py-3 text-right">Exact</th>
              <th className="px-4 py-3 text-right">Adj</th>
              <th className="px-4 py-3 text-right">Miss</th>
              <th className="px-4 py-3 text-right">Accuracy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2534]">
            {rows.map((row) => {
              const isMe = currentUserId != null && Number(currentUserId) === Number(row.userId);
              const prevRank = prevRanks[row.userId];
              const delta = prevRank != null ? prevRank - row.rank : 0;
              return (
                <motion.tr
                  layout
                  transition={SPRINGS.ui}
                  key={row.userId}
                  className={
                    isMe
                      ? 'bg-[#B6F23A]/12 ring-1 ring-inset ring-[#B6F23A]/45'
                      : 'hover:bg-[#1B2635]/60 transition'
                  }
                >
                  <td className="px-4 py-3 font-mono-num text-xs font-bold text-[#98A3B3]">
                    <div className="flex items-center gap-1.5">
                      {row.rank <= 3 ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F5C451]/15 text-[#F5C451]">
                          {row.rank}
                        </span>
                      ) : (
                        <span>#{row.rank}</span>
                      )}
                      {delta > 0 && (
                        <span className="inline-flex items-center text-[10px] font-bold text-[#25C58B]" title={`Up ${delta}`}>
                          <ArrowUp className="h-3 w-3" />
                          {delta}
                        </span>
                      )}
                      {delta < 0 && (
                        <span className="inline-flex items-center text-[10px] font-bold text-[#FF4545]" title={`Down ${Math.abs(delta)}`}>
                          <ArrowDown className="h-3 w-3" />
                          {Math.abs(delta)}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#223044] bg-[#1B2635] text-[11px] font-bold text-[#F5F7FA]">
                        {initials(row.displayName)}
                      </span>
                      <span className="font-semibold text-[#F5F7FA]">
                        {row.displayName}
                        {isMe && (
                          <span className="ml-2 rounded bg-[#B6F23A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#B6F23A]">
                            YOU
                          </span>
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num font-extrabold text-[#F5C451]">
                    <RollingNumber value={row.totalPoints} duration={500} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-xs text-[#98A3B3]">
                    {row.predictionsCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-xs font-semibold text-[#35D0A0]">
                    {row.exactHits}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-xs text-[#FFB84D]">
                    {row.adjacentHits}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-xs text-[#687386]">
                    {row.misses}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-xs font-semibold text-[#F5F7FA]">
                    {row.accuracyPct}%
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
