import React from 'react';
import { motion } from 'motion/react';
import { BallImg, BatSvg } from './Sprites';
import { EASINGS } from '../tokens';

/** FOUR (1.4 s): bat anticipation + swing, spinning ball w/ motion trail, rope ripple */
export default function FourEffect({ lite = false }) {
  return (
    <div className="relative flex h-24 w-[min(360px,calc(100vw-2rem))] items-center overflow-hidden rounded-xl border border-[#25C58B]/65 bg-[#0D1424]/94 px-4 shadow-2xl">
      <div className="absolute bottom-4 left-6 right-5 h-0.5 bg-[#23334B]" />

      {/* Handle-pivoted bat anticipation + swing */}
      <motion.div
        style={{ transformOrigin: '50% 8%' }}
        initial={{ rotate: -26, opacity: 0 }}
        animate={{ rotate: [-26, -54, 30, 18], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.4, times: [0, 0.16, 0.34, 1], ease: EASINGS.broadcast }}
        className="absolute left-3 top-1 h-20 w-7"
      >
        <BatSvg className="h-full w-full" />
      </motion.div>

      {/* Motion trail behind ground ball */}
      {!lite && (
        <motion.div
          initial={{ x: 24, opacity: 0, scaleX: 0.2 }}
          animate={{ x: [24, 240], opacity: [0, 0.55, 0], scaleX: [0.2, 1.3, 0.4] }}
          transition={{ duration: 1.4, times: [0, 0.55, 1], ease: 'easeOut' }}
          className="absolute bottom-6 left-6 h-1.5 w-16 origin-right rounded-full bg-gradient-to-r from-transparent to-[#25C58B]"
        />
      )}

      {/* Spinning ball along the ground */}
      <motion.div
        initial={{ x: 0, opacity: 0, rotate: 0 }}
        animate={{ x: [0, 0, 290], opacity: [0, 0, 1, 0], rotate: 960 }}
        transition={{ duration: 1.4, times: [0, 0.28, 0.85, 1], ease: 'easeOut' }}
        className="absolute bottom-4 left-8"
      >
        <BallImg className="h-6 w-6" />
      </motion.div>

      {/* Boundary rope ripple */}
      <motion.div
        initial={{ scaleY: 1, opacity: 0.5 }}
        animate={{ scaleY: [1, 1, 2.2, 0.75, 1], opacity: [0.5, 0.5, 1, 0.85, 0.35] }}
        transition={{ duration: 1.4, times: [0, 0.72, 0.82, 0.91, 1] }}
        className="absolute bottom-2.5 right-3 top-2.5 w-1.5 rounded-full bg-[#25C58B]"
      />

      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.88 }}
        animate={{ opacity: [0, 0, 1, 1, 0], y: [10, 10, 0, 0, -4], scale: [0.88, 0.88, 1.04, 1, 0.98] }}
        transition={{ duration: 1.4, times: [0, 0.45, 0.62, 0.88, 1] }}
        className="relative z-10 ml-auto mr-4 rounded-lg bg-[#25C58B] px-3.5 py-1.5 font-display text-lg font-extrabold uppercase tracking-wider text-[#080D18]"
      >
        Four
      </motion.div>
    </div>
  );
}
