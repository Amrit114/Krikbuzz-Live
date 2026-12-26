import React from 'react';
import BallBadge from '../common/BallBadge';
import EmptyState from '../ui/EmptyState';
import { Radio } from 'lucide-react';

function symbolForBall(b) {
  if (b.wicket) return 'W';
  if (b.extraType === 'WIDE') return b.extras > 1 ? `${b.extras}Wd` : 'Wd';
  if (b.extraType === 'NO_BALL') return b.batterRuns > 0 ? `${b.batterRuns}+Nb` : 'Nb';
  if (b.extraType === 'BYE') return `${b.extras}B`;
  if (b.extraType === 'LEG_BYE') return `${b.extras}Lb`;
  return String(b.runs ?? b.totalRuns ?? 0);
}

export default function CommentaryFeed({ balls = [], commentary = [], maxHeight = '520px' }) {
  const bySeq = new Map(commentary.map((c) => [c.sequenceNo, c.text]));

  if (balls.length === 0) {
    return (
      <EmptyState
        icon={Radio}
        title="Waiting for deliveries"
        description="Ball-by-ball updates and AI commentary stream here automatically."
      />
    );
  }

  return (
    <div className="space-y-2.5 overflow-y-auto pr-1" style={{ maxHeight }}>
      {balls.map((b) => {
        const seq = b.seq ?? b.sequenceNo;
        const sym = symbolForBall(b);
        const line = b.commentary || bySeq.get(seq);
        const isWicket = Boolean(b.wicket);
        const isSix = sym === '6';
        return (
          <article
            key={seq}
            className={`animate-ball-pop flex items-start gap-3 rounded-lg border px-3.5 py-3 ${
              isWicket
                ? 'border-[#FF5263]/40 bg-[#FF5263]/8'
                : isSix
                ? 'border-[#F5C451]/35 bg-[#F5C451]/6'
                : 'border-[#223044] bg-[#101722]'
            }`}
          >
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <BallBadge symbol={sym} size="sm" />
              <span className="font-mono-num text-[10px] text-[#687386]">
                {b.over ?? b.overNumber}.{b.ball ?? b.deliveryInOver}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F5F7FA]">
                  {b.bowlerName || 'Bowler'} to {b.strikerName || 'Batter'}
                </span>
                <span className="font-mono-num text-[10px] text-[#687386]">seq #{seq}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#98A3B3]">
                {line || `${b.runs ?? b.totalRuns ?? 0} run(s)${isWicket ? ' — WICKET!' : ''}.`}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
