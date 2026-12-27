import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { SPRINGS } from '../tokens';

/** Trophy unlock toast shown when a new user achievement appears */
export default function AchievementUnlockCard({ achievement, onDismiss }) {
  if (!achievement) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={SPRINGS.card}
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed right-4 top-20 z-50 flex w-[min(320px,calc(100vw-2rem))] items-center gap-3 rounded-xl border border-[#F6C453]/65 bg-[#0D1424]/96 p-3.5 shadow-2xl"
    >
      <img src="/images/trophy.png" alt="" className="h-10 w-10 shrink-0 object-contain" />
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#F6C453]">
          Achievement Unlocked
        </div>
        <div className="truncate text-sm font-bold text-[#F5F7FC]">{achievement.title}</div>
        {achievement.description && (
          <div className="truncate text-[11px] text-[#9BAAC0]">{achievement.description}</div>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss achievement notification"
        className="rounded p-1 text-[#9BAAC0] hover:bg-[#19263D]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}
