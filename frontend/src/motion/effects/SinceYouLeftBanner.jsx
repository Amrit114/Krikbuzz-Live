import React from 'react';
import { History, X } from 'lucide-react';

/** Single calm reconnect summary instead of replaying old animations */
export default function SinceYouLeftBanner({ summary, onDismiss }) {
  if (!summary) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#45B8E8]/45 bg-[#121D30]/92 px-4 py-2.5 text-xs"
    >
      <div className="flex items-center gap-2 text-[#F5F7FC]">
        <History className="h-4 w-4 shrink-0 text-[#45B8E8]" />
        <span>
          <strong>Since you left:</strong> {summary.count} ball{summary.count === 1 ? '' : 's'} ·{' '}
          <span className="font-mono-num font-bold text-[#B6F23A]">{summary.runs} run{summary.runs === 1 ? '' : 's'}</span>
          {summary.wickets > 0 && (
            <>
              {' '}· <span className="font-mono-num font-bold text-[#FF4545]">{summary.wickets} wicket{summary.wickets === 1 ? '' : 's'}</span>
            </>
          )}
          {summary.boundaries > 0 && (
            <>
              {' '}· <span className="font-mono-num text-[#F6C453]">{summary.boundaries} boundar{summary.boundaries === 1 ? 'y' : 'ies'}</span>
            </>
          )}
        </span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss reconnect summary"
        className="rounded p-1 text-[#9BAAC0] hover:bg-[#19263D] hover:text-[#F5F7FC]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
