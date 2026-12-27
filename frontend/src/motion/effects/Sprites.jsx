import React from 'react';

/** Clean inline SVG fallbacks until bat.png / stump.png / bail.png / stumps.png are supplied */
export function BatSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 28 96" className={className} aria-hidden="true" fill="none">
      <rect x="11" y="2" width="6" height="28" rx="3" fill="#23334B" stroke="#9BAAC0" strokeWidth="1" />
      <rect x="10" y="26" width="8" height="6" rx="1.5" fill="#F5F7FC" />
      <rect x="5" y="31" width="18" height="62" rx="4" fill="#E8C27A" stroke="#9C7132" strokeWidth="1.5" />
      <line x1="14" y1="34" x2="14" y2="89" stroke="#C5984E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function StumpSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 12 64" className={className} aria-hidden="true" fill="none">
      <rect x="2.5" y="2" width="7" height="60" rx="2" fill="#F6C453" stroke="#9C7132" strokeWidth="1" />
    </svg>
  );
}

export function BailSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 26 8" className={className} aria-hidden="true" fill="none">
      <rect x="1" y="2" width="24" height="4" rx="2" fill="#FFE28A" stroke="#9C7132" strokeWidth="0.9" />
    </svg>
  );
}

export function BallImg({ className = '' }) {
  return (
    <img
      src="/images/cricket-ball.png"
      alt=""
      aria-hidden="true"
      className={`rounded-full object-contain ${className}`}
    />
  );
}
