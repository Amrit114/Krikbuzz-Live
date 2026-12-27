import React, { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

const MOCK_OVER = [
  { seq: 901, batterRuns: 1, runs: 1, extraType: 'NONE', wicket: false },
  { seq: 902, batterRuns: 4, runs: 4, extraType: 'NONE', wicket: false },
  { seq: 903, batterRuns: 0, runs: 0, extraType: 'NONE', wicket: false },
  { seq: 904, batterRuns: 6, runs: 6, extraType: 'NONE', wicket: false },
  { seq: 905, batterRuns: 0, runs: 1, extraType: 'WIDE', extras: 1, wicket: false },
  { seq: 906, batterRuns: 2, runs: 2, extraType: 'NONE', wicket: false },
];

/**
 * Development-only trigger panel for inspecting all src/motion/ moments.
 * Guarded by import.meta.env.DEV at call sites so Vite excludes it from prod builds.
 */
export default function DevTriggerPanel({ effects }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 left-4 z-50 inline-flex items-center gap-1.5 rounded-lg border border-[#23334B] bg-[#0D1424]/95 px-2.5 py-1.5 text-[11px] font-bold text-[#9BAAC0] shadow-lg hover:text-[#F5F7FC] lg:bottom-4 lg:left-64"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#B6F23A]" /> Effects Lab
      </button>
    );
  }

  const triggers = [
    { label: 'Dot', run: () => effects.triggerManual('DOT', { label: 'Dot' }) },
    { label: 'Single (1)', run: () => effects.triggerManual('RUN', { label: '1 Run' }) },
    { label: 'Four', run: () => effects.triggerManual('FOUR', { label: 'Four' }) },
    { label: 'Six', run: () => effects.triggerManual('SIX', { label: 'Six' }) },
    { label: 'Wicket', run: () => effects.triggerManual('WICKET', { label: 'Wicket' }) },
    { label: 'Wide', run: () => effects.triggerManual('EXTRA', { label: 'Wide' }) },
    { label: 'No Ball', run: () => effects.triggerManual('EXTRA', { label: 'No Ball' }) },
    {
      label: 'Over Done',
      run: () =>
        effects.triggerManual('OVER_COMPLETE', {
          label: 'Over 5 Complete',
          title: '14 runs',
          chips: MOCK_OVER,
        }),
    },
    {
      label: 'Innings Break',
      run: () =>
        effects.showInningsBreak({
          title: 'End of Innings 1',
          scoreText: 'IND 178/6 (20.0 ov)',
          targetText: 'AUS need 179 runs from 120 balls to win.',
        }),
    },
    {
      label: 'Match Result',
      run: () =>
        effects.showMatchResult({
          resultText: 'India won by 12 runs',
          matchTitle: 'Demo Match Complete',
          matchKey: 'demo',
        }),
    },
    {
      label: 'Since You Left',
      run: () => effects.triggerSinceYouLeftPreview(),
    },
  ];

  return (
    <div className="fixed bottom-20 left-4 z-50 w-64 rounded-xl border border-[#23334B] bg-[#0D1424]/95 p-3 shadow-2xl lg:bottom-4 lg:left-64">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#B6F23A]">
          DEV Effects Lab
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close dev effects panel"
          className="rounded p-1 text-[#9BAAC0] hover:bg-[#19263D] hover:text-[#F5F7FC]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {triggers.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={t.run}
            className="rounded-lg border border-[#23334B] bg-[#121D30] px-2 py-1.5 text-[11px] font-semibold text-[#F5F7FC] transition hover:border-[#B6F23A]/60"
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
