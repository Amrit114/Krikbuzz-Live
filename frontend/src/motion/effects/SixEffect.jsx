import React from 'react';
import { motion } from 'motion/react';
import { BallImg, BatSvg } from './Sprites';
import SparkCanvas from './SparkCanvas';
import { EASINGS } from '../tokens';

/**
 * SIX (2.0 s): wind-up, 80 ms contact freeze, parabolic flight w/ trail & growth,
 * fading shadow, floodlight flare, canvas sparks.
 */
export default function SixEffect({ lite = false }) {
  return (
    <div className="relative h-36 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#F6C453]/75 bg-[#0D1424]/95 shadow-2xl">
      {/* Floodlight flare */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: [0, 0, 0.34, 0.14, 0], scale: [0.92, 0.92, 1.04, 1.08, 1.1] }}
        transition={{ duration: 2.0, times: [0, 0.2, 0.36, 0.78, 1] }}
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 82% 16%, rgba(246,196,83,0.92), rgba(246,196,83,0) 62%)',
        }}
      />

      {!lite && (
        <SparkCanvas
          count={30}
          color="#F6C453"
          originX={0.18}
          originY={0.62}
          className="absolute inset-0 h-full w-full"
        />
      )}

      {/* Wind-up + 80ms hold at contact (times 0.24..0.28 = 80ms of 2000ms) + follow-through */}
      <motion.div
        style={{ transformOrigin: '50% 8%' }}
        initial={{ rotate: -58, opacity: 0 }}
        animate={{ rotate: [-58, -76, -8, -8, 56, 36], opacity: [0, 1, 1, 1, 1, 0] }}
        transition={{ duration: 2.0, times: [0, 0.14, 0.24, 0.28, 0.42, 1], ease: EASINGS.broadcast }}
        className="absolute bottom-4 left-4 h-24 w-8"
      >
        <BatSvg className="h-full w-full" />
      </motion.div>

      <div className="absolute inset-x-4 bottom-4 h-0.5 bg-[#23334B]" />

      {/* Ground shadow drifts & fades */}
      <motion.div
        initial={{ x: 0, scaleX: 0.75, opacity: 0 }}
        animate={{ x: [0, 0, 175, 325], scaleX: [0.75, 0.75, 0.32, 0.55], opacity: [0, 0.42, 0.08, 0] }}
        transition={{ duration: 2.0, times: [0, 0.28, 0.62, 1], ease: 'linear' }}
        className="absolute bottom-3 left-10 h-2 w-8 rounded-full bg-black/75"
      />

      {/* Parabolic ball flight (slows at apex, accelerates down, grows toward viewer) */}
      <motion.div
        initial={{ x: 0, opacity: 0 }}
        animate={{ x: [0, 0, 325], opacity: [0, 0, 1, 1, 0] }}
        transition={{ duration: 2.0, times: [0, 0.28, 0.9, 1], ease: 'linear' }}
        className="absolute bottom-10 left-10"
      >
        <motion.div
          initial={{ y: 24, scale: 0.72 }}
          animate={{ y: [24, 24, -70, 30], scale: [0.72, 0.72, 1.32, 1.58], rotate: 900 }}
          transition={{
            duration: 2.0,
            times: [0, 0.28, 0.62, 1],
            ease: ['linear', EASINGS.launch, EASINGS.gravity],
          }}
        >
          <BallImg className="h-6 w-6" />
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.84 }}
        animate={{ opacity: [0, 0, 1, 1, 0], y: [12, 12, 0, 0, -4], scale: [0.84, 0.84, 1.06, 1, 0.98] }}
        transition={{ duration: 2.0, times: [0, 0.44, 0.6, 0.88, 1] }}
        className="absolute right-5 top-5 rounded-lg bg-[#F6C453] px-4 py-1.5 font-display text-2xl font-extrabold uppercase tracking-wider text-[#080D18]"
      >
        Six
      </motion.div>
    </div>
  );
}
