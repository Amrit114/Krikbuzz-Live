import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import TeamBadge from '../ui/TeamBadge';
import EmptyState from '../ui/EmptyState';
import { History } from 'lucide-react';

export default function MatchHistoryTable({ matches = [], selectedKey, onSelect }) {
  if (matches.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No matching historical records"
        description="Try clearing or adjusting your filters to view stored matches."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#223044] bg-[#151E2B]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#223044] bg-[#101722] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#687386]">
            <tr>
              <th className="px-4 py-3">Match</th>
              <th className="px-4 py-3">Format</th>
              <th className="px-4 py-3">Innings Scores</th>
              <th className="px-4 py-3">Result</th>
              <th className="px-4 py-3">Top Performer</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1B2534]">
            {matches.map((m) => {
              const key = m.slug || String(m.id);
              const active = selectedKey === key;
              return (
                <tr
                  key={m.id}
                  onClick={() => onSelect(key)}
                  className={`cursor-pointer transition ${
                    active ? 'bg-[#B6F23A]/8' : 'hover:bg-[#1B2635]/60'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex -space-x-1.5">
                        <TeamBadge shortName={m.team1Short} size="sm" />
                        <TeamBadge shortName={m.team2Short} size="sm" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F5F7FA]">{m.title}</div>
                        <div className="text-[11px] text-[#687386]">{m.venue}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[#98A3B3]">{m.matchType}</td>
                  <td className="px-4 py-3 font-mono-num text-[#F5F7FA]">
                    <div>{m.innings1Score}</div>
                    <div className="text-[#98A3B3]">{m.innings2Score}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#35D0A0]">{m.resultSummary}</td>
                  <td className="px-4 py-3 text-[#98A3B3]">
                    <div className="text-[#F5F7FA]">{m.topBatter}</div>
                    <div className="text-[10px] text-[#687386]">{m.bestBowler}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(key);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-1.5 font-semibold text-[#B6F23A] hover:border-[#B6F23A]/50"
                    >
                      Inspect <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
