import React from 'react';

export default function ChartCard({ title, subtitle, badge, actions, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-[#223044] bg-[#151E2B] p-4 sm:p-5 ${className}`}>
      {(title || badge || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {title && (
                <h3 className="font-display text-sm font-bold text-[#F5F7FA]">{title}</h3>
              )}
              {badge && (
                <span className="rounded border border-[#223044] bg-[#101722] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#98A3B3]">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="mt-0.5 text-xs text-[#687386]">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
