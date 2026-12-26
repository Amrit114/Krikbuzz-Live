import React from 'react';

export default function PageHeader({ eyebrow, title, description, actions, badge }) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#1B2534] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        {(eyebrow || badge) && (
          <div className="flex flex-wrap items-center gap-2">
            {eyebrow && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A3B3]">
                {eyebrow}
              </span>
            )}
            {badge}
          </div>
        )}
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-sm text-[#98A3B3] leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
