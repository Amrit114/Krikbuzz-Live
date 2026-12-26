import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#223044] bg-[#101722] px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B2635] text-[#687386]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-[#F5F7FA]">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-[#98A3B3]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
