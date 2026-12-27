import React from 'react';
import { motion } from 'motion/react';
import { BailSvg, BallImg, StumpSvg } from './Sprites';
import { EASINGS } from '../tokens';

/**
 * WICKET (1.8 s): 120 ms freeze at impact, small screen shake, middle stump tilts back,
 * outer stumps splay, bails spin up and fall under gravity, brief dim.
 */
export default function WicketEffect({ lite = false }) {
  return (
    <>
      {/* Brief screen dim (single smooth opacity curve <= 0.36) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 0.36, 0.22, 0] }}
        transition={{ duration: 1.8, times: [0, 0.22, 0.35, 0.78, 1] }}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 bg-[#080D18]"
      />
      <motion.div
        animate={lite ? {} : { x: [0, 0, -4, 4, -2, 0] }}
        transition={{ duration: 1.8, times: [0, 0.26, 0.33, 0.39, 0.45, 0.52] }}
        className="relative flex h-32 w-[min(340px,calc(100vw-2rem))] items-center justify-between overflow-hidden rounded-xl border border-[#FF4545]/75 bg-[#0D1424]/95 px-6 shadow-2xl"
      >
        <div className="relative h-24 w-28">
          {/* Ball strikes & freezes ~120ms (0.24..0.31 of 1800ms) */}
          <motion.div
            initial={{ x: -110, y: -10, opacity: 0 }}
            animate={{ x: [-110, 0, 0, 62, 100], y: [-10, 0, 0, -8, 22], opacity: [0, 1, 1, 0.9, 0] }}
            transition={{ duration: 1.8, times: [0, 0.24, 0.31, 0.58, 1], ease: 'easeOut' }}
            className="absolute bottom-8 left-6"
          >
            <BallImg className="h-6 w-6" />
          </motion.div>

          {/* 3 separate stumps */}
          <motion.div
            style={{ transformOrigin: '50% 100%' }}
            animate={{ rotate: [0, 0, -18, -24], x: [0, 0, -4, -6] }}
            transition={{ duration: 1.8, times: [0, 0.31, 0.58, 1], ease: EASINGS.broadcast }}
            className="absolute bottom-2 left-8 h-16 w-3"
          >
            <StumpSvg className="h-full w-full" />
          </motion.div>
          <motion.div
            style={{ transformOrigin: '50% 100%' }}
            animate={{ rotate: [0, 0, 44, 58], x: [0, 0, 8, 14], y: [0, 0, -10, 2] }}
            transition={{ duration: 1.8, times: [0, 0.31, 0.55, 1], ease: EASINGS.broadcast }}
            className="absolute bottom-2 left-12 h-16 w-3"
          >
            <StumpSvg className="h-full w-full" />
          </motion.div>
          <motion.div
            style={{ transformOrigin: '50% 100%' }}
            animate={{ rotate: [0, 0, 16, 22], x: [0, 0, 4, 6] }}
            transition={{ duration: 1.8, times: [0, 0.31, 0.58, 1], ease: EASINGS.broadcast }}
            className="absolute bottom-2 left-16 h-16 w-3"
          >
            <StumpSvg className="h-full w-full" />
          </motion.div>

          {/* 2 separate bails spin up and fall under gravity */}
          <motion.div
            animate={{
              x: [0, 0, -24, -44],
              y: [0, 0, -48, 26],
              rotate: [0, 0, -260, -520],
              opacity: [1, 1, 1, 0],
            }}
            transition={{
              duration: 1.8,
              times: [0, 0.31, 0.58, 1],
              ease: ['linear', EASINGS.launch, EASINGS.gravity],
            }}
            className="absolute bottom-[72px] left-[33px] h-2 w-6"
          >
            <BailSvg className="h-full w-full" />
          </motion.div>
          <motion.div
            animate={{
              x: [0, 0, 28, 52],
              y: [0, 0, -56, 26],
              rotate: [0, 0, 300, 600],
              opacity: [1, 1, 1, 0],
            }}
            transition={{
              duration: 1.8,
              times: [0, 0.31, 0.55, 1],
              ease: ['linear', EASINGS.launch, EASINGS.gravity],
            }}
            className="absolute bottom-[72px] left-[51px] h-2 w-6"
          >
            <BailSvg className="h-full w-full" />
          </motion.div>

          <div className="absolute bottom-2 left-4 right-2 h-0.5 bg-[#23334B]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.86 }}
          animate={{ opacity: [0, 0, 1, 1, 0], y: [10, 10, 0, 0, -4], scale: [0.86, 0.86, 1.06, 1, 0.98] }}
          transition={{ duration: 1.8, times: [0, 0.32, 0.48, 0.88, 1] }}
          className="rounded-lg bg-[#FF4545] px-4 py-1.5 font-display text-xl font-extrabold uppercase tracking-wider text-white"
        >
          Wicket
        </motion.div>
      </motion.div>
    </>
  );
}
