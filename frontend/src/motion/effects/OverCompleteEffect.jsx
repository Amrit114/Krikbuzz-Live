import React from 'react';
import { motion } from 'motion/react';
import BallBadge from '../../components/common/BallBadge';
import { formatBallSymbol } from '../../utils/cricketFormat';

/** Over complete (900 ms): six ball chips gather into an over summary with total runs */
export default function OverCompleteEffect({ label = 'Over Complete', title = '', chips = [] }) {
  const list = Array.isArray(chips) ? chips.slice(0, 6) : [];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: [0, 1, 1, 0], y: [12, 0, 0, -6], scale: [0.95, 1, 1, 0.97] }}
      transition={{ duration: 0.9, times: [0, 0.2, 0.82, 1], ease: 'easeOut' }}
      className="flex flex-col items-center gap-2 rounded-xl border border-[#45B8E8]/55 bg-[#0D1424]/95 px-4 py-3 shadow-2xl"
    >
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#45B8E8]">
        <span>{label}</span>
        <span className="font-mono-num text-[#F5F7FC]">{title}</span>
      </div>
      {list.length > 0 && (
        <div className="flex items-center gap-1">
          {list.map((b, i) => (
            <motion.div
              key={`${i}-${b?.seq ?? i}`}
              initial={{ x: (i - 2.5) * 14, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.35, delay: i * 0.03 }}
            >
              <BallBadge symbol={formatBallSymbol(b)} size="sm" />
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
