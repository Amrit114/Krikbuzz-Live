import React from 'react';

export default function BallBadge({ symbol, size = 'md', isNew = false }) {
  const s = String(symbol ?? '0');
  const upper = s.toUpperCase();
  let style = 'bg-[#19263D] text-[#9BAAC0] border-[#293B57]';
  let label = s;

  if (upper === 'W') {
    style = 'bg-[#FF4545]/20 text-[#FF5E5E] border-[#FF4545]/60';
    label = 'W';
  } else if (upper === '6') {
    style = 'bg-[#F6C453]/20 text-[#F6C453] border-[#F6C453]/65';
  } else if (upper === '4') {
    style = 'bg-[#25C58B]/20 text-[#25C58B] border-[#25C58B]/60';
  } else if (upper.includes('WD') || upper.includes('NB') || upper.endsWith('B') || upper.endsWith('LB')) {
    style = 'bg-[#FFB84D]/16 text-[#FFB84D] border-[#FFB84D]/50';
    label = upper;
  } else if (s === '3') {
    style = 'bg-[#A78BFA]/18 text-[#C4B5FD] border-[#A78BFA]/50';
  } else if (s === '2') {
    style = 'bg-[#45B8E8]/20 text-[#7DD3FC] border-[#45B8E8]/55';
  } else if (s === '1') {
    style = 'bg-[#45B8E8]/12 text-[#45B8E8] border-[#45B8E8]/40';
  }

  const dims =
    size === 'sm'
      ? 'min-w-[28px] h-[28px] text-[10px] px-1.5'
      : 'min-w-[34px] h-[34px] text-xs px-2';

  return (
    <span
      title={`Delivery: ${label}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border font-mono-num font-bold tracking-tight transition-transform ${
        isNew ? 'animate-delivery-enter ring-2 ring-[var(--kb-accent)]/40' : ''
      } ${dims} ${style}`}
    >
      {label}
    </span>
  );
}
