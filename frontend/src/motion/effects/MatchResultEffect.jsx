import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { SPRINGS } from '../tokens';

/**
 * Match result (2.5 s display): trophy rises, single lazy canvas-confetti burst,
 * result text & link to scorecard.
 */
export default function MatchResultEffect({ title, subtitle, matchKey = 'demo', lite = false, staticOnly = false }) {
  useEffect(() => {
    if (lite || staticOnly) return;
    let cancelled = false;
    import('canvas-confetti')
      .then((mod) => {
        if (cancelled) return;
        const confetti = mod.default;
        confetti({
          particleCount: 55,
          spread: 68,
          origin: { y: 0.72 },
          colors: ['#F6C453', '#25C58B', '#B6F23A', '#45B8E8'],
          disableForReducedMotion: true,
        });
      })
      .catch(() => {
        // Silently skip if confetti chunk unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [lite, staticOnly]);

  return (
    <motion.div
      initial={staticOnly ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRINGS.card}
      className="pointer-events-auto flex w-[min(360px,calc(100vw-2rem))] flex-col items-center gap-2.5 rounded-2xl border border-[#F6C453]/70 bg-[#0D1424]/96 p-5 text-center shadow-2xl"
    >
      <motion.img
        src="/images/trophy.png"
        alt="Match trophy"
        initial={staticOnly ? {} : { y: 20, scale: 0.8 }}
        animate={{ y: 0, scale: 1 }}
        transition={SPRINGS.ui}
        className="h-14 w-14 object-contain"
      />
      <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#F6C453]">
        Match Result
      </span>
      <h3 className="font-display text-lg font-extrabold text-[#F5F7FC]">{title}</h3>
      {subtitle && <p className="text-xs text-[#9BAAC0]">{subtitle}</p>}
      <Link
        to={`/history?match=${matchKey}`}
        className="mt-1 rounded-lg bg-[#F6C453] px-4 py-1.5 text-xs font-bold text-[#080D18] hover:opacity-90"
      >
        View Scorecard
      </Link>
    </motion.div>
  );
}
