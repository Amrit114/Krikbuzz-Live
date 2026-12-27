import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { SPRINGS } from '../tokens';

/** Dismissible full card for innings break — persists until user dismisses */
export default function InningsBreakCard({ info, onDismiss }) {
  if (!info) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRINGS.card}
      role="dialog"
      aria-label="Innings break summary"
      className="pointer-events-auto fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl border border-[#F6C453]/55 bg-[#0D1424]/96 p-5 shadow-2xl lg:bottom-8"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#F6C453]">
            Innings Break
          </span>
          <h3 className="mt-1 font-display text-lg font-extrabold text-[#F5F7FC]">
            {info.title || 'End of Innings'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss innings break card"
          className="rounded-lg p-1.5 text-[#9BAAC0] hover:bg-[#19263D] hover:text-[#F5F7FC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {info.scoreText && (
        <div className="mt-3 rounded-xl border border-[#23334B] bg-[#121D30] px-4 py-3 font-mono-num text-2xl font-extrabold text-[#F5F7FC]">
          {info.scoreText}
        </div>
      )}
      {info.targetText && (
        <p className="mt-2.5 text-sm font-semibold text-[#25C58B]">{info.targetText}</p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080D18] hover:opacity-90"
        >
          Continue
        </button>
      </div>
    </motion.div>
  );
}
