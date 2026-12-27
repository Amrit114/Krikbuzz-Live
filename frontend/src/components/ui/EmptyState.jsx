import React from 'react';
import { StaticStumpsEmblem } from '../animations/CricketAnimations';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#223044] bg-[#101722]/85 px-6 py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-[#1B2635] text-[#687386]">
        {Icon ? <Icon className="h-6 w-6" /> : <StaticStumpsEmblem size={38} />}
      </div>
      <h3 className="text-sm font-bold text-[#F5F7FA]">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-[#98A3B3]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
