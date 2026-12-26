import React from 'react';

export default function LoadingState({ label = 'Loading data…', variant = 'cards', rows = 3 }) {
  if (variant === 'table') {
    return (
      <div className="space-y-2.5 p-4" role="status" aria-label={label}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-[#1B2635]" />
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-32 animate-pulse rounded-xl border border-[#223044] bg-[#151E2B]"
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
