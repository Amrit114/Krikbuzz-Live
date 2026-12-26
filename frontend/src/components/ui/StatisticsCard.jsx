import React from 'react';

export default function StatisticsCard({ label, value, subtext, icon: Icon, accent = 'default' }) {
  const accentColor =
    accent === 'lime'
      ? 'text-[#B6F23A]'
      : accent === 'mint'
      ? 'text-[#35D0A0]'
      : accent === 'gold'
      ? 'text-[#F5C451]'
      : accent === 'wicket'
      ? 'text-[#FF5263]'
      : accent === 'warning'
      ? 'text-[#FFB84D]'
      : 'text-[#F5F7FA]';

  return (
    <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 transition hover:border-[#2F415B]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#98A3B3]">
          {label}
        </span>
        {Icon && (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B2635] text-[#98A3B3]">
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className={`mt-2.5 font-mono-num text-2xl font-extrabold tracking-tight ${accentColor}`}>
        {value}
      </div>
      {subtext && <div className="mt-1 text-xs text-[#687386]">{subtext}</div>}
    </div>
  );
}
