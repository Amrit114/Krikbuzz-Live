import React from 'react';
import BallBadge from '../common/BallBadge';

export default function RecentBalls({
  deliveries = [],
  limit = 12,
  label = 'This Over / Recent Deliveries',
  size = 'sm',
  latestSeq = null,
}) {
  const list = deliveries.slice(-limit);
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-[#687386]">
          <span>{label}</span>
          {list.length > 0 && (
            <span className="font-mono-num text-[#98A3B3]">Last {list.length}</span>
          )}
        </div>
      )}
      {list.length === 0 ? (
        <span className="text-xs text-[#687386]">Awaiting deliveries…</span>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {list.map((sym, idx) => {
            const isNewest = idx === list.length - 1;
            const itemKey =
              isNewest && latestSeq != null
                ? `seq-${latestSeq}-${sym}`
                : `pos-${deliveries.length - list.length + idx}-${sym}`;
            return (
              <BallBadge
                key={itemKey}
                symbol={sym}
                size={size}
                isNew={isNewest && latestSeq != null}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
