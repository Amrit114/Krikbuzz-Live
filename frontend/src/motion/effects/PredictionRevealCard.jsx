import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { RollingNumber } from '../../components/animations/CricketAnimations';
import { SPRINGS } from '../tokens';

/** Calm result reveal shown when an over prediction scores */
export default function PredictionRevealCard({ prediction, onDismiss }) {
  if (!prediction) return null;
  const hit = Number(prediction.points ?? 0) > 0;
  const exact = Number(prediction.points ?? 0) === 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10 }}
      transition={SPRINGS.card}
      role="status"
      aria-live="polite"
      className={`pointer-events-auto fixed bottom-24 left-4 z-50 w-[min(320px,calc(100vw-2rem))] rounded-xl border bg-[#0D1424]/95 p-4 shadow-2xl lg:bottom-6 lg:left-64 ${
        exact
          ? 'border-[#B6F23A]/70'
          : hit
          ? 'border-[#F6C453]/65'
          : 'border-[#23334B]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BAAC0]">
            Over {prediction.over} Result
          </span>
          <h4 className="mt-0.5 text-sm font-bold text-[#F5F7FC]">
            {exact ? 'Exact call!' : hit ? 'Close call!' : 'Missed this over'}
          </h4>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss prediction result"
          className="rounded p-1 text-[#9BAAC0] hover:bg-[#19263D]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-2.5 flex items-center justify-between font-mono-num text-xs">
        <div className="text-[#9BAAC0]">
          Pick <strong className="text-[#F5F7FC]">{prediction.bucket}</strong> · Actual{' '}
          <strong className="text-[#F5F7FC]">{prediction.actualRuns}</strong>
        </div>
        <div className={`text-base font-extrabold ${hit ? 'text-[#B6F23A]' : 'text-[#6C7D98]'}`}>
          +<RollingNumber value={prediction.points ?? 0} duration={500} /> pts
        </div>
      </div>
    </motion.div>
  );
}
