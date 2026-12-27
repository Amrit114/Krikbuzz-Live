import React, { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

const TRIGGERS = [
  { kind: 'DELIVERY', label: 'Delivery (0–3)', tone: 'border-[#45B8E8]/50 text-[#45B8E8]' },
  { kind: 'FOUR', label: 'Four', tone: 'border-[#25C58B]/60 text-[#25C58B]' },
  { kind: 'SIX', label: 'Six', tone: 'border-[#F6C453]/60 text-[#F6C453]' },
  { kind: 'WICKET', label: 'Wicket', tone: 'border-[#FF4545]/60 text-[#FF5E5E]' },
  { kind: 'WD', label: 'Wide', tone: 'border-[#FFB84D]/60 text-[#FFB84D]' },
  { kind: 'NB', label: 'No Ball', tone: 'border-[#FFB84D]/60 text-[#FFB84D]' },
];

/**
 * Development-only trigger panel for inspecting cricket animations locally.
 * Guarded behind import.meta.env.DEV at call site so Vite excludes it from production builds.
 */
export default function DevAnimationPanel({ onTrigger }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 left-4 z-50 inline-flex items-center gap-1.5 rounded-lg border border-[#23334B] bg-[#121D30]/95 px-2.5 py-1.5 text-[11px] font-bold text-[#9BAAC0] shadow-lg hover:text-[#F5F7FC] lg:bottom-4 lg:left-64"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#B6F23A]" /> Anim Lab
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 left-4 z-50 w-60 rounded-xl border border-[#23334B] bg-[#121D30]/95 p-3 shadow-2xl lg:bottom-4 lg:left-64">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#B6F23A]">
          DEV Animation Panel
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close dev animation panel"
          className="rounded p-1 text-[#9BAAC0] hover:bg-[#19263D] hover:text-[#F5F7FC]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {TRIGGERS.map((t) => (
          <button
            key={t.kind}
            type="button"
            onClick={() => onTrigger?.(t.kind, t.label)}
            className={`rounded-lg border bg-[#0D1424] px-2 py-1.5 text-[11px] font-bold transition hover:bg-[#19263D] ${t.tone}`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
