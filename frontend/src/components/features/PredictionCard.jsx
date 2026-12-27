import React from 'react';
import { Lock } from 'lucide-react';

export default function PredictionCard({
  bucket,
  label,
  description,
  votes = 0,
  totalVotes = 0,
  selected = false,
  disabled = false,
  onSelect,
}) {
  const ratio = totalVotes > 0 ? Math.max(0, Math.min(1, votes / totalVotes)) : 0;
  const pct = Math.round(ratio * 100);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(bucket)}
      className={`flex min-h-[140px] flex-col justify-between rounded-xl border p-5 sm:p-6 text-left transition-all duration-200 ${
        selected
          ? 'border-[#B6F23A] bg-[#B6F23A]/12 ring-1 ring-inset ring-[#B6F23A]/45'
          : 'border-[#223044] bg-[#101722] hover:-translate-y-0.5 hover:border-[#35D0A0]/60'
      } disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num text-2xl font-extrabold text-[#F5F7FA]">{label}</span>
          {selected && (
            <span className="animate-lock-close inline-flex items-center gap-1 rounded-md bg-[#B6F23A] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#080B12]">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
        </div>
        {description && <p className="mt-1.5 text-xs text-[#98A3B3]">{description}</p>}
      </div>

      <div className="mt-5 space-y-1.5">
        <div className="flex justify-between font-mono-num text-[11px] text-[#687386]">
          <span>{votes} pick{votes === 1 ? '' : 's'}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#1B2635]">
          <div
            className={`h-full w-full origin-left transition-transform duration-500 ease-out ${
              selected ? 'bg-[#B6F23A]' : 'bg-[#35D0A0]'
            }`}
            style={{ transform: `scaleX(${ratio})` }}
          />
        </div>
      </div>
    </button>
  );
}
