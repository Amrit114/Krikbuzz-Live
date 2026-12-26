import React from 'react';
import BallBadge from '../common/BallBadge';

export default function RecentBalls({ deliveries = [], limit = 12, label = 'Recent Deliveries', size = 'sm' }) {
  const list = deliveries.slice(-limit);
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#687386]">
          {label}
        </div>
      )}
      {list.length === 0 ? (
        <span className="text-xs text-[#687386]">Awaiting deliveries…</span>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {list.map((sym, idx) => (
            <BallBadge key={`${idx}-${sym}`} symbol={sym} size={size} />
          ))}
        </div>
      )}
    </div>
  );
}
