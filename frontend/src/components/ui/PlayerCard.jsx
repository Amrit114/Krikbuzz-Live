import React from 'react';

export default function PlayerCard({ role, name, statLine, active = false, accent = 'default' }) {
  const roleColor =
    accent === 'lime'
      ? 'text-[#B6F23A]'
      : accent === 'mint'
      ? 'text-[#35D0A0]'
      : 'text-[#687386]';

  return (
    <div
      className={`rounded-lg border px-3 py-2.5 transition ${
        active
          ? 'border-[#B6F23A]/40 bg-[#1B2635]'
          : 'border-[#223044] bg-[#101722]'
      }`}
    >
      <div className={`flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.06em] ${roleColor}`}>
        <span>{role}</span>
        {active && <span className="text-[#B6F23A]">On Strike</span>}
      </div>
      <div className="mt-1 truncate text-sm font-semibold text-[#F5F7FA]">
        {name || '—'}
      </div>
      {statLine && (
        <div className="mt-0.5 font-mono-num text-[11px] text-[#98A3B3]">{statLine}</div>
      )}
    </div>
  );
}
