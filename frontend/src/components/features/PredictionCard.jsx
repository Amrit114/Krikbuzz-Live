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
  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(bucket)}
      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-[#B6F23A] bg-[#B6F23A]/10'
          : 'border-[#223044] bg-[#101722] hover:-translate-y-0.5 hover:border-[#35D0A0]/60'
      } disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num text-lg font-extrabold text-[#F5F7FA]">{label}</span>
          {selected && (
            <span className="inline-flex items-center gap-1 rounded bg-[#B6F23A] px-2 py-0.5 text-[10px] font-bold text-[#080B12]">
              <Lock className="h-3 w-3" /> Picked
            </span>
          )}
        </div>
        {description && <p className="mt-1 text-xs text-[#98A3B3]">{description}</p>}
      </div>

      <div className="mt-4 space-y-1.5">
        <div className="flex justify-between font-mono-num text-[11px] text-[#687386]">
          <span>{votes} pick{votes === 1 ? '' : 's'}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#1B2635]">
          <div
            className={`transition-[width] duration-500 ease-out ${selected ? 'h-full bg-[#B6F23A]' : 'h-full bg-[#35D0A0]'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </button>
  );
}
