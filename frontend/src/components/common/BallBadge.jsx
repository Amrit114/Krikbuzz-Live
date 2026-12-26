import React from 'react';

export default function BallBadge({ symbol, size = 'md' }) {
  const s = String(symbol ?? '0');
  let style = 'bg-[#1B2635] text-[#98A3B3] border-[#29384F]';

  if (s === 'W') {
    style = 'bg-[#FF5263]/18 text-[#FF5263] border-[#FF5263]/55';
  } else if (s === '6') {
    style = 'bg-[#F5C451]/18 text-[#F5C451] border-[#F5C451]/55';
  } else if (s === '4') {
    style = 'bg-[#35D0A0]/18 text-[#35D0A0] border-[#35D0A0]/55';
  } else if (s.includes('Wd') || s.includes('Nb')) {
    style = 'bg-[#FFB84D]/15 text-[#FFB84D] border-[#FFB84D]/45';
  } else if (s === '1' || s === '2' || s === '3') {
    style = 'bg-[#B6F23A]/12 text-[#B6F23A] border-[#B6F23A]/35';
  }

  const dims =
    size === 'sm'
      ? 'min-w-[26px] h-[26px] text-[11px] px-1'
      : 'min-w-[32px] h-[32px] text-xs px-1.5';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border font-mono-num font-bold ${dims} ${style}`}
    >
      {s}
    </span>
  );
}
