import React from 'react';
import { CricketSeamLoader } from '../animations/CricketAnimations';

export default function LoadingState({ label = 'Loading data…', variant = 'cards', rows = 3 }) {
  if (variant === 'table') {
    return (
      <div className="space-y-2.5 p-4" role="status" aria-label={label}>
        <div className="mb-3 flex items-center gap-2 text-xs text-[#98A3B3]">
          <CricketSeamLoader size={16} />
          <span>{label}</span>
        </div>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="kb-skeleton h-10 rounded-lg border border-[#223044]" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-3" role="status" aria-label={label}>
      <div className="flex items-center gap-2 text-xs text-[#98A3B3]">
        <CricketSeamLoader size={16} />
        <span>{label}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="kb-skeleton h-32 rounded-xl border border-[#223044]"
          />
        ))}
      </div>
    </div>
  );
}
