import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bot,
  Gamepad2,
  History,
  Home,
  LineChart,
  MessageSquare,
  Radio,
  Shield,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export const NAV_GROUPS = [
  {
    label: 'Matchday',
    items: [
      { to: '/', label: 'Home', icon: Home, end: true },
      { to: '/live', label: 'Live Matches', icon: Radio, liveDot: true },
      { to: '/matches/demo', label: 'Match Centre', icon: Zap },
    ],
  },
  {
    label: 'Compete',
    items: [
      { to: '/predictions', label: 'Predictions', icon: BarChart3 },
      { to: '/arena', label: 'Cricket Arena', icon: Gamepad2 },
      { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
      { to: '/chat', label: 'Community Chat', icon: MessageSquare },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/history', label: 'Match History', icon: History },
      { to: '/analytics', label: 'Analytics', icon: LineChart },
      { to: '/ai-review', label: 'AI Analyst', icon: Bot },
    ],
  },
];

export default function AppSidebar({ onNavigate }) {
  const { user } = useAuthStore();

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
      isActive
        ? 'bg-[#B6F23A]/12 text-[#B6F23A] ring-1 ring-inset ring-[#B6F23A]/30'
        : 'text-[#98A3B3] hover:bg-[#151E2B] hover:text-[#F5F7FA]'
    }`;

  return (
    <aside
      aria-label="Primary navigation"
      className="kb-sidebar-surface flex h-full w-60 flex-col border-r border-[#1B2534]"
    >
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 border-b border-[#1B2534] px-4">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B6F23A] text-[#080B12]">
            <Activity className="h-4.5 w-4.5" strokeWidth={2.75} />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[15px] font-extrabold tracking-tight text-[#F5F7FA]">
                KRIKBUZZ
              </span>
              <span className="rounded bg-[#FF5263]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FF5263]">
                Live
              </span>
            </div>
            <p className="text-[10px] font-medium text-[#687386]">Broadcast &amp; Analytics</p>
          </div>
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#687386]">
              {group.label}
            </div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={linkClass}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.liveDot && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF5263] animate-live-dot" />
                )}
              </NavLink>
            ))}
          </div>
        ))}

        {/* Account Group */}
        <div className="space-y-1 border-t border-[#1B2534] pt-4">
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#687386]">
            Account
          </div>
          <NavLink to="/profile" onClick={onNavigate} className={linkClass}>
            <User className="h-4 w-4 shrink-0" />
            <span className="truncate">Profile</span>
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" onClick={onNavigate} className={linkClass}>
              <Shield className="h-4 w-4 shrink-0" />
              <span className="truncate">Admin Dashboard</span>
            </NavLink>
          )}
        </div>
      </nav>

      {/* Bottom Broadcast Status Strip */}
      <div className="border-t border-[#1B2534] p-3">
        <Link
          to="/matches/demo"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2.5 text-xs hover:border-[#35D0A0]/50 transition"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5263]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5263] animate-live-dot" />
              On Air
            </div>
            <div className="mt-0.5 truncate font-semibold text-[#F5F7FA]">IND vs AUS Demo</div>
          </div>
          <span className="rounded bg-[#1B2635] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#B6F23A]">
            LIVE
          </span>
        </Link>
      </div>
    </aside>
  );
}
