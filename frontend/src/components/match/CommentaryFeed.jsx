import React, { useLayoutEffect, useRef } from 'react';
import { Radio } from 'lucide-react';
import BallBadge from '../common/BallBadge';
import EmptyState from '../ui/EmptyState';
import { formatBallSymbol } from '../../utils/cricketFormat';

export default function CommentaryFeed({ balls = [], commentary = [], maxHeight = '520px' }) {
  const bySeq = new Map(commentary.map((c) => [c.sequenceNo, c.text]));
  const listRef = useRef(null);
  const prevScrollHeightRef = useRef(0);
  const prevFirstSeqRef = useRef(null);

  const firstSeq = balls[0] ? (balls[0].seq ?? balls[0].sequenceNo) : null;

  // Preserve reading position when new commentary prepends while scrolled down
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const prepended =
      prevFirstSeqRef.current != null &&
      firstSeq != null &&
      firstSeq !== prevFirstSeqRef.current;

    if (prepended && el.scrollTop > 40) {
      const delta = el.scrollHeight - prevScrollHeightRef.current;
      if (delta > 0) {
        el.scrollTop += delta;
      }
    }
    prevScrollHeightRef.current = el.scrollHeight;
    prevFirstSeqRef.current = firstSeq;
  }, [balls.length, firstSeq]);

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
    <div ref={listRef} className="space-y-2.5 overflow-y-auto pr-1" style={{ maxHeight }}>
      {balls.map((b, idx) => {
        const seq = b.seq ?? b.sequenceNo;
        const sym = formatBallSymbol(b);
        const upper = sym.toUpperCase();
        const line = b.commentary || bySeq.get(seq);
        const isWicket = Boolean(b.wicket);
        const isSix = upper === '6';
        const isFour = upper === '4';
        const isExtra = upper.includes('WD') || upper.includes('NB') || upper.endsWith('B') || upper.endsWith('LB');

        return (
          <article
            key={seq}
            className={`${idx === 0 ? 'animate-commentary-in ' : ''}flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
              isWicket
                ? 'border-[#FF4545]/50 bg-[#FF4545]/10'
                : isSix
                ? 'border-[#F6C453]/45 bg-[#F6C453]/8'
                : isFour
                ? 'border-[#25C58B]/40 bg-[#25C58B]/8'
                : isExtra
                ? 'border-[#FFB84D]/35 bg-[#FFB84D]/6'
                : 'border-[#223044] bg-[#101722]'
            }`}
          >
            <div className="flex flex-col items-center gap-1 pt-0.5">
              <BallBadge symbol={sym} size="sm" isNew={idx === 0} />
              <span className="font-mono-num text-[10px] text-[#687386]">
                {b.over ?? b.overNumber}.{b.ball ?? b.deliveryInOver}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F5F7FA]">
                  {b.bowlerName || 'Bowler'} to {b.strikerName || 'Batter'}
                  {isWicket && (
                    <span className="ml-2 rounded bg-[#FF4545] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      Wicket
                    </span>
                  )}
                  {isSix && (
                    <span className="ml-2 rounded bg-[#F6C453] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#080D18]">
                      Six
                    </span>
                  )}
                  {isFour && (
                    <span className="ml-2 rounded bg-[#25C58B] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#080D18]">
                      Four
                    </span>
                  )}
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
