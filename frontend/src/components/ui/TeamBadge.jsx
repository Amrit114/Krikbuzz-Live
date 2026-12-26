import React from 'react';

const TEAM_COLORS = {
  IND: { bg: '#162945', border: '#2D5DA1', text: '#6CB2FF' },
  AUS: { bg: '#2C2612', border: '#8C741A', text: '#F5C451' },
  ENG: { bg: '#2B161E', border: '#8C2A44', text: '#FF7087' },
  SA: { bg: '#122921', border: '#226E54', text: '#35D0A0' },
  NZ: { bg: '#1E242E', border: '#465166', text: '#E2E8F0' },
  PAK: { bg: '#12291B', border: '#1E6B3C', text: '#4ADE80' },
  SL: { bg: '#19213A', border: '#384D8C', text: '#93C5FD' },
  WI: { bg: '#2C181C', border: '#7A2E3A', text: '#FCA5A5' },
};

export default function TeamBadge({ shortName = 'TM', size = 'md', showRing = true }) {
  const code = String(shortName || 'TM').toUpperCase().slice(0, 3);
  const style = TEAM_COLORS[code] || { bg: '#1B2635', border: '#2D3E55', text: '#F5F7FA' };
  const dims =
    size === 'sm'
      ? 'h-7 w-7 text-[10px] rounded-md'
      : size === 'lg'
      ? 'h-12 w-12 text-sm rounded-xl'
      : size === 'xl'
      ? 'h-14 w-14 text-base rounded-xl'
      : 'h-9 w-9 text-[11px] rounded-lg';

  return (
    <span
      aria-label={`${code} badge`}
      style={{
        backgroundColor: style.bg,
        borderColor: showRing ? style.border : 'transparent',
        color: style.text,
      }}
      className={`inline-flex shrink-0 items-center justify-center border font-display font-extrabold tracking-wide ${dims}`}
    >
      {code}
    </span>
  );
}
