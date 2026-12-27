import React from 'react';
import { motion } from 'motion/react';
import { BallImg, BatSvg } from './Sprites';
import SparkCanvas from './SparkCanvas';

/** Dot ball (500 ms): pitches, bounces, stops at the bat + small dust puff */
export default function DotBallEffect({ lite = false }) {
  return (
    <div className="relative h-16 w-64 overflow-hidden rounded-xl border border-[#23334B] bg-[#0D1424]/92 px-3 shadow-xl">
      <div className="absolute inset-x-3 bottom-3 h-0.5 bg-[#23334B]" />
      {!lite && (
        <SparkCanvas
          count={10}
          color="#9BAAC0"
          originX={0.5}
          originY={0.78}
          className="absolute inset-0 h-full w-full"
        />
      )}
      <div className="absolute bottom-2 right-5 h-12 w-4">
        <BatSvg className="h-full w-full" />
      </div>
      <motion.div
        initial={{ x: 0, y: -18, opacity: 0 }}
        animate={{ x: [0, 108, 178], y: [-18, 6, -1], opacity: [0, 1, 0] }}
        transition={{ duration: 0.5, times: [0, 0.55, 1], ease: 'easeOut' }}
        className="absolute bottom-4 left-3"
      >
        <BallImg className="h-5 w-5" />
      </motion.div>
    </div>
  );
}
