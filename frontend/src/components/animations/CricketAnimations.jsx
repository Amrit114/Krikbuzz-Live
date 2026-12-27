import React, { useEffect, useRef, useState } from 'react';
import { usePreferencesStore } from '../../store/preferencesStore';

export function RollingNumber({ value, duration = 350, className = '' }) {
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

    if (!motionEnabled || reduced || from === to || Math.abs(to - from) > 50) {
      setDisplay(to);
      return;
    }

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
  }, [numeric, value, isNum, motionEnabled, duration]);

  return <span className={className}>{display}</span>;
}

export function CricketSeamLoader({ size = 22, className = '' }) {
  return (
    <img
      src="/images/cricket-ball.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`animate-seam-spin shrink-0 rounded-full object-contain ${className}`}
    />
  );
}

/* Inline SVG bat fallback until /images/bat.png is supplied */
function BatGraphic({ className = '' }) {
  return (
    <svg viewBox="0 0 28 96" className={className} aria-hidden="true" fill="none">
      <rect x="11" y="2" width="6" height="28" rx="3" fill="#23334B" stroke="#9BAAC0" strokeWidth="1" />
      <rect x="10" y="26" width="8" height="6" rx="1.5" fill="#F5F7FC" />
      <rect x="5" y="31" width="18" height="62" rx="4" fill="#E8C27A" stroke="#9C7132" strokeWidth="1.5" />
      <line x1="14" y1="34" x2="14" y2="89" stroke="#C5984E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* Inline SVG stump & bail fallback until /images/stump.png and /images/bail.png are supplied */
function StumpGraphic({ className = '' }) {
  return (
    <svg viewBox="0 0 12 64" className={className} aria-hidden="true" fill="none">
      <rect x="2.5" y="2" width="7" height="60" rx="2" fill="#F6C453" stroke="#9C7132" strokeWidth="1" />
    </svg>
  );
}

function BailGraphic({ className = '' }) {
  return (
    <svg viewBox="0 0 26 8" className={className} aria-hidden="true" fill="none">
      <rect x="1" y="2" width="24" height="4" rx="2" fill="#FFE28A" stroke="#9C7132" strokeWidth="0.9" />
    </svg>
  );
}

export function StaticStumpsEmblem({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <rect x="17" y="14" width="6" height="44" rx="2" fill="var(--kb-gold)" fillOpacity="0.85" />
      <rect x="29" y="14" width="6" height="44" rx="2" fill="var(--kb-gold)" fillOpacity="0.95" />
      <rect x="41" y="14" width="6" height="44" rx="2" fill="var(--kb-gold)" fillOpacity="0.85" />
      <rect x="18" y="10" width="12" height="3.5" rx="1.5" fill="var(--kb-text-2)" />
      <rect x="34" y="10" width="12" height="3.5" rx="1.5" fill="var(--kb-text-2)" />
      <line x1="10" y1="58" x2="54" y2="58" stroke="var(--kb-border)" strokeWidth="2" strokeLinecap="round" />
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

/**
 * Non-blocking symbolic cricket event overlay (pointer-events: none).
 * Positioned strictly in the lower-right safe stage so the main score is never obscured.
 */
export function EventCelebrationOverlay({ event }) {
  if (!event) return null;

  const { kind, id, staticOnly } = event;

  // Wide / No-ball / Bye / Leg-bye: 400ms amber badge pulse only — NO full-screen effect
  if (kind === 'WD' || kind === 'NB' || kind === 'BYE' || kind === 'LB' || kind === 'EXTRA') {
    return (
      <div
        key={id}
        aria-hidden="true"
        className={`${staticOnly ? '' : 'animate-extra-pulse '}pointer-events-none fixed bottom-24 right-4 z-50 rounded-lg border border-[#FFB84D]/60 bg-[#121D30]/95 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFB84D] shadow-lg lg:bottom-6`}
      >
        {kind === 'WD' ? 'Wide Ball' : kind === 'NB' ? 'No Ball' : kind}
      </div>
    );
  }

  // Static reduced-motion badge fallback (zero movement, zero flash)
  if (staticOnly) {
    const tone =
      kind === 'WICKET'
        ? 'border-[#FF4545] bg-[#FF4545] text-white'
        : kind === 'SIX'
        ? 'border-[#F6C453] bg-[#F6C453] text-[#080D18]'
        : kind === 'FOUR'
        ? 'border-[#25C58B] bg-[#25C58B] text-[#080D18]'
        : 'border-[#45B8E8] bg-[#121D30] text-[#F5F7FC]';
    return (
      <div
        key={id}
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-24 right-4 z-50 rounded-lg border px-3.5 py-2 font-display text-sm font-extrabold uppercase tracking-wider shadow-xl lg:bottom-6 ${tone}`}
      >
        {kind === 'DELIVERY' ? 'Ball' : kind}
      </div>
    );
  }

  // DELIVERY (dot, 1, 2, 3) — 600ms pitch bounce + slight squash + shrinking shadow
  if (kind === 'DELIVERY') {
    return (
      <div
        key={id}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-24 right-4 z-50 h-14 w-64 overflow-hidden rounded-xl border border-[#23334B] bg-[#121D30]/90 px-3 shadow-xl lg:bottom-6"
      >
        <div className="absolute inset-x-3 bottom-3 h-0.5 bg-[#23334B]" />
        <div className="kb-deliv-shadow absolute bottom-2.5 left-4 h-1.5 w-6 rounded-full bg-black/70" />
        <div className="kb-deliv-x absolute bottom-4 left-3">
          <div className="kb-deliv-y">
            <img src="/images/cricket-ball.png" alt="" className="h-5 w-5 rounded-full object-contain" />
          </div>
        </div>
      </div>
    );
  }

  // FOUR — 1.2s handle-pivot bat swing + spinning ground ball + rippling boundary rope
  if (kind === 'FOUR') {
    return (
      <div
        key={id}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-24 right-4 z-50 flex h-24 w-[min(360px,calc(100vw-2rem))] items-center overflow-hidden rounded-xl border border-[#25C58B]/60 bg-[#0D1424]/92 px-4 shadow-2xl lg:bottom-6"
      >
        <div className="kb-four-bat absolute left-3 top-1 h-20 w-7">
          <BatGraphic className="h-full w-full" />
        </div>
        <div className="absolute bottom-4 left-6 right-5 h-0.5 bg-[#23334B]" />
        <div className="kb-rope-ripple absolute bottom-2.5 right-3 top-2.5 w-1.5 rounded-full bg-[#25C58B]" />
        <div className="kb-four-ball-x absolute bottom-4 left-8">
          <img src="/images/cricket-ball.png" alt="" className="kb-ball-spin-fast h-6 w-6 rounded-full object-contain" />
        </div>
        <div className="kb-label-land-four relative z-10 ml-auto mr-4 rounded-lg bg-[#25C58B] px-3.5 py-1.5 font-display text-lg font-extrabold uppercase tracking-wider text-[#080D18]">
          Four
        </div>
      </div>
    );
  }

  // SIX — 1.8s fuller swing + parabola (slow apex, fast drop) + growing ball + shadow + floodlight flare
  if (kind === 'SIX') {
    return (
      <div
        key={id}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-24 right-4 z-50 h-36 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#F6C453]/70 bg-[#0D1424]/92 shadow-2xl lg:bottom-6"
      >
        {/* Soft floodlight flare (single smooth opacity curve) */}
        <div
          className="kb-floodlight-flare absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 18%, rgba(246,196,83,0.9), rgba(246,196,83,0) 60%)',
          }}
        />
        <div className="kb-six-bat absolute bottom-4 left-4 h-24 w-8">
          <BatGraphic className="h-full w-full" />
        </div>
        <div className="absolute inset-x-4 bottom-4 h-0.5 bg-[#23334B]" />
        <div className="kb-six-shadow absolute bottom-3 left-10 h-2 w-8 rounded-full bg-black/75" />
        <div className="kb-six-x absolute bottom-10 left-10">
          <div className="kb-six-y">
            <img src="/images/cricket-ball.png" alt="" className="kb-ball-spin-fast h-6 w-6 rounded-full object-contain" />
          </div>
        </div>
        <div className="kb-label-land-six absolute right-5 top-5 rounded-lg bg-[#F6C453] px-4 py-1.5 font-display text-2xl font-extrabold uppercase tracking-wider text-[#080D18]">
          Six
        </div>
      </div>
    );
  }

  // WICKET — 1.6s ball strike + 3 stumps (middle tilts back, outers splay) + 2 bails + brief dim
  return (
    <>
      <div
        key={`dim-${id}`}
        aria-hidden="true"
        className="kb-wicket-dim pointer-events-none fixed inset-0 z-40 bg-[#080D18]"
      />
      <div
        key={id}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-24 right-4 z-50 flex h-32 w-[min(340px,calc(100vw-2rem))] items-center justify-between overflow-hidden rounded-xl border border-[#FF4545]/75 bg-[#0D1424]/95 px-6 shadow-2xl lg:bottom-6"
      >
        <div className="relative h-24 w-28">
          {/* Strike ball */}
          <img
            src="/images/cricket-ball.png"
            alt=""
            className="kb-wkt-ball absolute bottom-8 left-6 h-6 w-6 rounded-full object-contain"
          />
          {/* 3 separate stumps */}
          <div className="kb-stump-left absolute bottom-2 left-8 h-16 w-3">
            <StumpGraphic className="h-full w-full" />
          </div>
          <div className="kb-stump-mid absolute bottom-2 left-12 h-16 w-3">
            <StumpGraphic className="h-full w-full" />
          </div>
          <div className="kb-stump-right absolute bottom-2 left-16 h-16 w-3">
            <StumpGraphic className="h-full w-full" />
          </div>
          {/* 2 separate bails */}
          <div className="kb-bail-left absolute bottom-[72px] left-[33px] h-2 w-6">
            <BailGraphic className="h-full w-full" />
          </div>
          <div className="kb-bail-right absolute bottom-[72px] left-[51px] h-2 w-6">
            <BailGraphic className="h-full w-full" />
          </div>
          <div className="absolute bottom-2 left-4 right-2 h-0.5 bg-[#23334B]" />
        </div>
        <div className="kb-label-land-wkt rounded-lg bg-[#FF4545] px-4 py-1.5 font-display text-xl font-extrabold uppercase tracking-wider text-white">
          Wicket
        </div>
      </div>
    </>
  );
}
