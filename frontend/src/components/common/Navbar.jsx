import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BellOff,
  LogOut,
  Shield,
  Sparkles,
  Trophy,
  User,
  WifiOff,
  Zap,
  Menu,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [offline, setOffline] = useState(!navigator.onLine);
  const [alertsEnabled, setAlertsEnabled] = useState(
    localStorage.getItem('krikbuzz_wicket_alerts') === 'true'
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const toggleAlerts = async () => {
    if (!alertsEnabled && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return;
    }
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    localStorage.setItem('krikbuzz_wicket_alerts', String(next));
  };

  const navLinks = [
    { to: '/', label: 'Home', icon: Activity },
    { to: '/matches/demo', label: 'Live Match', icon: Zap, live: true },
    { to: '/ai-review', label: 'AI Review & History', icon: Sparkles },
    { to: '/predictions', label: 'Predictions', icon: BarChart3 },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  ];
  if (user?.role === 'ADMIN') {
    navLinks.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-lg shadow-emerald-500/20">
            <Activity className="h-5 w-5 text-slate-950" strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-white">
                KRIK<span className="text-emerald-400">BUZZ</span>
              </span>
              <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-400 ring-1 ring-red-500/40">
                Live
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Real-Time Cricket & AI</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} end={item.to === '/'}>
              {item.live && <span className="h-2 w-2 rounded-full bg-red-500 animate-live-dot" />}
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {offline && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
              <WifiOff className="h-3.5 w-3.5" /> Offline
            </span>
          )}

          <button
            onClick={toggleAlerts}
            title={alertsEnabled ? 'Wicket alerts active' : 'Enable wicket alerts'}
            className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              alertsEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
            }`}
          >
            {alertsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-sm text-slate-200 hover:border-emerald-500/40 transition"
              >
                <User className="h-4 w-4 text-emerald-400" />
                <span className="max-w-[110px] truncate font-medium">
                  {user.displayName || user.name}
                </span>
                {user.role === 'ADMIN' && (
                  <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                    ADMIN
                  </span>
                )}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Logout"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-400 hover:border-red-500/40 hover:text-red-300 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 hover:text-white transition"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition shadow-md shadow-emerald-500/20"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-800 bg-[#070b14] px-4 py-3 lg:hidden space-y-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMenuOpen(false)}
              className={linkClass}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg bg-slate-800 px-3 py-2 text-center text-sm font-medium text-white"
                >
                  {user.displayName || user.name}
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                    navigate('/');
                  }}
                  className="rounded-lg bg-red-500/20 px-3 py-2 text-sm font-medium text-red-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg border border-slate-700 px-3 py-2 text-center text-sm font-medium text-slate-200"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-center text-sm font-semibold text-slate-950"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
