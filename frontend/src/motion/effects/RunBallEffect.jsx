import React from 'react';
import { motion } from 'motion/react';
import { BallImg } from './Sprites';

/** 1, 2, 3 runs (600 ms): ball runs swiftly along the ground */
export default function RunBallEffect({ label = 'RUN' }) {
  return (
    <div className="relative flex h-14 w-64 items-center overflow-hidden rounded-xl border border-[#45B8E8]/45 bg-[#0D1424]/92 px-3 shadow-xl">
      <div className="absolute inset-x-3 bottom-3 h-0.5 bg-[#23334B]" />
      <motion.div
        initial={{ x: 0, opacity: 0, rotate: 0 }}
        animate={{ x: 200, opacity: [0, 1, 1, 0], rotate: 540 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="absolute bottom-3.5 left-3"
      >
        <BallImg className="h-5 w-5" />
      </motion.div>
      <motion.span
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: [0, 1, 0], y: [4, 0, -2] }}
        transition={{ duration: 0.6 }}
        className="ml-auto rounded bg-[#45B8E8]/20 px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#45B8E8]"
      >
        {label}
      </motion.span>
    </div>
  );
}
