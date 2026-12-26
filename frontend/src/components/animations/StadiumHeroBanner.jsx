import React from 'react';
import { BatSwingAnimation, BowlingAnimation } from './CricketAnimations';

export default function StadiumHeroBanner({ children }) {
  return (
    <section
      className="relative overflow-hidden rounded-xl border border-[#223044] bg-[#101722] px-5 py-6 sm:px-7 sm:py-7"
    >
      {/* Subtle geometric stadium floodlight & pitch SVG backdrop (local, zero network fetch) */}
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
      >
        <ellipse cx="600" cy="260" rx="580" ry="150" stroke="var(--kb-accent-2)" strokeWidth="2" fill="none" />
        <ellipse cx="600" cy="260" rx="360" ry="90" stroke="var(--kb-accent)" strokeWidth="1.5" strokeDasharray="8 6" fill="none" />
        <rect x="556" y="185" width="88" height="75" fill="var(--kb-accent)" fillOpacity="0.16" />
        <circle cx="140" cy="40" r="90" fill="var(--kb-accent-2)" fillOpacity="0.15" />
        <circle cx="1060" cy="40" r="90" fill="var(--kb-accent)" fillOpacity="0.15" />
      </svg>

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="hidden shrink-0 items-center gap-4 lg:flex">
          <BowlingAnimation />
          <BatSwingAnimation />
        </div>
      </div>
    </section>
  );
}
