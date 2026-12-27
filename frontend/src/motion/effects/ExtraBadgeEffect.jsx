import React from 'react';
import { motion } from 'motion/react';

/** Wide / No-ball / Bye / Leg-bye (400 ms): amber signal badge */
export default function ExtraBadgeEffect({ label = 'Extra' }) {
  return (
    <motion.div
      initial={{ opacity: 0.6, scale: 0.9 }}
      animate={{ opacity: [0.6, 1, 1, 0], scale: [0.9, 1.08, 1, 0.96] }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="rounded-lg border border-[#FFB84D]/65 bg-[#0D1424]/95 px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#FFB84D] shadow-lg"
    >
      {label}
    </motion.div>
  );
}
