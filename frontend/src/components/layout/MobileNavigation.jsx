import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, Bot, Home, MessageSquare, Radio } from 'lucide-react';

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/matches/demo', label: 'Live', icon: Radio },
  { to: '/predictions', label: 'Predict', icon: BarChart3 },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
  { to: '/ai-review', label: 'Analyst', icon: Bot },
];

export default function MobileNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="kb-header-surface pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#1B2534] lg:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
                isActive ? 'text-[#B6F23A]' : 'text-[#687386] hover:text-[#98A3B3]'
              }`
            }
          >
            <tab.icon className="h-4.5 w-4.5" />
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
