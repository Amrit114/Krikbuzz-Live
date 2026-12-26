import React from 'react';

export default function BallBadge({ symbol, size = 'md' }) {
  const s = String(symbol ?? '0');
  let color = 'bg-slate-800 text-slate-300 border-slate-700';

  if (s === 'W') {
    color = 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm shadow-rose-500/20';
  } else if (s === '6') {
    color = 'bg-amber-500/20 text-amber-300 border-amber-400/50 shadow-sm shadow-amber-500/20';
  } else if (s === '4') {
    color = 'bg-sky-500/20 text-sky-300 border-sky-400/50';
  } else if (s.includes('Wd') || s.includes('Nb')) {
    color = 'bg-violet-500/20 text-violet-300 border-violet-500/40';
  } else if (s === '1' || s === '2' || s === '3') {
    color = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }

  const dims =
    size === 'sm'
      ? 'min-w-[26px] h-[26px] text-[11px] px-1'
      : 'min-w-[34px] h-[34px] text-xs px-1.5';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-mono-num font-bold ${dims} ${color}`}
    >
      {s}
    </span>
  );
}
