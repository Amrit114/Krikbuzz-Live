import React, { useEffect, useRef, useState } from 'react';
import { usePreferencesStore } from '../../store/preferencesStore';

export function RollingNumber({ value, className = '' }) {
  const numeric = Number(value);
  const isNum = Number.isFinite(numeric);
  const { motionEnabled } = usePreferencesStore();
  const [display, setDisplay] = useState(isNum ? numeric : value);
  const prevRef = useRef(isNum ? numeric : 0);

  useEffect(() => {
    if (!isNum) {
      setDisplay(value);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const from = prevRef.current;
    const to = numeric;
    prevRef.current = to;

    if (!motionEnabled || reduced || from === to || Math.abs(to - from) > 40) {
      setDisplay(to);
      return;
    }

    const duration = 280;
    const start = performance.now();
    let rafId = null;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [numeric, value, isNum, motionEnabled]);

  return <span className={className}>{display}</span>;
}

export function CricketSeamLoader({ size = 24, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`animate-seam-spin shrink-0 ${className}`}
      fill="none"
    >
      <circle cx="16" cy="16" r="13" fill="var(--kb-wicket)" fillOpacity="0.9" />
      <path
        d="M8.5 7.5 C 14 13, 14 19, 8.5 24.5"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeDasharray="2.2 2"
        strokeLinecap="round"
      />
      <path
        d="M23.5 7.5 C 18 13, 18 19, 23.5 24.5"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeDasharray="2.2 2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BatSwingAnimation({ className = '' }) {
  const { motionEnabled } = usePreferencesStore();
  return (
    <svg
      viewBox="0 0 180 76"
      className={`h-16 w-40 ${className}`}
      aria-hidden="true"
      fill="none"
    >
      <line x1="8" y1="66" x2="172" y2="66" stroke="var(--kb-border)" strokeWidth="2" strokeDasharray="5 4" />
      <line x1="16" y1="42" x2="16" y2="66" stroke="var(--kb-gold)" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="21" y1="42" x2="21" y2="66" stroke="var(--kb-gold)" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="26" y1="42" x2="26" y2="66" stroke="var(--kb-gold)" strokeWidth="2.5" strokeLinecap="round" />
      <g className={motionEnabled ? 'animate-bat-swing' : ''}>
        <rect x="33" y="20" width="5" height="18" rx="2" fill="var(--kb-text-2)" />
        <rect x="31" y="36" width="9" height="26" rx="2.5" fill="var(--kb-gold)" />
      </g>
      <g className={motionEnabled ? 'animate-ball-launch' : ''}>
        <circle cx="52" cy="52" r="5" fill="var(--kb-wicket)" />
        <path d="M49 49 L55 55" stroke="var(--kb-text)" strokeWidth="1" strokeDasharray="2 1" />
      </g>
    </svg>
  );
}

export function BowlingAnimation({ className = '' }) {
  const { motionEnabled } = usePreferencesStore();
  return (
    <svg
      viewBox="0 0 150 68"
      className={`h-14 w-32 ${className}`}
      aria-hidden="true"
      fill="none"
    >
      <line x1="8" y1="58" x2="142" y2="58" stroke="var(--kb-border)" strokeWidth="2" />
      <circle cx="28" cy="20" r="5" fill="var(--kb-accent-2)" />
      <line x1="28" y1="25" x2="28" y2="44" stroke="var(--kb-accent-2)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="28" y1="44" x2="22" y2="58" stroke="var(--kb-accent-2)" strokeWidth="3" strokeLinecap="round" />
      <line x1="28" y1="44" x2="35" y2="58" stroke="var(--kb-accent-2)" strokeWidth="3" strokeLinecap="round" />
      <g className={motionEnabled ? 'animate-bowler-arm' : ''}>
        <line x1="28" y1="30" x2="28" y2="12" stroke="var(--kb-accent)" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle
        cx="42"
        cy="42"
        r="4"
        fill="var(--kb-wicket)"
        className={motionEnabled ? 'animate-delivery-travel' : ''}
      />
      <line x1="126" y1="36" x2="126" y2="58" stroke="var(--kb-gold)" strokeWidth="2" />
      <line x1="131" y1="36" x2="131" y2="58" stroke="var(--kb-gold)" strokeWidth="2" />
      <line x1="136" y1="36" x2="136" y2="58" stroke="var(--kb-gold)" strokeWidth="2" />
    </svg>
  );
}

export function AiTypingIndicator() {
  return (
    <span className="inline-flex items-center gap-1" aria-label="AI is analyzing">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--kb-accent)] kb-dot-1" />
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--kb-accent)] kb-dot-2" />
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--kb-accent)] kb-dot-3" />
    </span>
  );
}

export function playSoftEventChime(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = type === 'SIX' ? 660 : type === 'FOUR' ? 520 : 280;
    osc.type = type === 'WICKET' ? 'triangle' : 'sine';
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Audio silently skipped when unavailable
  }
}

export function EventCelebrationOverlay({ event }) {
  const { celebrationsEnabled } = usePreferencesStore();
  if (!event || !celebrationsEnabled) return null;

  const isWicket = event.kind === 'WICKET';
  const isSix = event.kind === 'SIX';
  const isFour = event.kind === 'FOUR';
  // Keep floating celebration banner focused on major cricket moments (extras show inline on Scoreboard)
  if (!isWicket && !isSix && !isFour) return null;

  const border = isWicket
    ? 'border-[var(--kb-wicket)]'
    : isSix
    ? 'border-[var(--kb-gold)]'
    : 'border-[var(--kb-accent-2)]';

  const badgeColor = isWicket
    ? 'bg-[var(--kb-wicket)] text-white'
    : isSix
    ? 'bg-[var(--kb-gold)] text-[#080D18]'
    : 'bg-[var(--kb-accent-2)] text-[#080D18]';

  const label = `${event.kind}!`;

  return (
    <div
      key={event.id}
      role="status"
      aria-live="polite"
      className={`animate-celebration pointer-events-none fixed right-4 top-20 z-50 flex items-center gap-3 rounded-xl border ${border} bg-[#151E2B] px-4 py-3 shadow-2xl`}
    >
      <span
        className={`rounded-lg px-2.5 py-1 font-display font-extrabold tracking-wide ${badgeColor} ${
          isSix ? 'text-base' : 'text-sm'
        }`}
      >
        {label}
      </span>
      <div className="min-w-0">
        <div className="text-xs font-bold text-[#F5F7FA]">{event.title}</div>
        {event.subtitle && <div className="text-[11px] text-[#98A3B3]">{event.subtitle}</div>}
      </div>
    </div>
  );
}
