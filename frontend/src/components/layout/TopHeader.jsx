import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BellOff, LogOut, Menu, Radio, User, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { usePreferencesStore } from '../../store/preferencesStore';
import { useUiStore } from '../../store/uiStore';
import ThemeSwitcher from '../ui/ThemeSwitcher';

const ROUTE_TITLES = {
  '/': 'Home',
  '/live': 'Live Matches',
  '/predictions': 'Predictions',
  '/arena': 'Cricket Arena',
  '/leaderboard': 'Leaderboard',
  '/chat': 'Community Chat',
  '/history': 'Match History',
  '/analytics': 'Analytics',
  '/ai-review': 'AI Analyst',
  '/ai-analyst': 'AI Analyst',
  '/profile': 'Profile',
  '/admin': 'Admin Dashboard',
};

export default function TopHeader({ drawerOpen, onToggleDrawer }) {
  const { user, logout } = useAuthStore();
  const { soundEnabled, updatePreference } = usePreferencesStore();
  const setAudioUnlocked = useUiStore((s) => s.setAudioUnlocked);
  const navigate = useNavigate();
  const location = useLocation();
  const [offline, setOffline] = useState(!navigator.onLine);
  const [alertsEnabled, setAlertsEnabled] = useState(
    localStorage.getItem('krikbuzz_wicket_alerts') === 'true'
  );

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

  const pageTitle = location.pathname.startsWith('/matches/')
    ? 'Match Centre'
    : ROUTE_TITLES[location.pathname] || 'Krikbuzz Live';

  return (
    <header className="kb-header-surface sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#1B2534] px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#223044] bg-[#151E2B] text-[#F5F7FA] lg:hidden"
        >
          {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate font-display text-sm font-bold text-[#F5F7FA] sm:text-[15px]">
            {pageTitle}
          </span>
          <span className="hidden text-[#223044] sm:inline">|</span>
          <Link
            to="/matches/demo"
            className="hidden items-center gap-1.5 rounded-full border border-[#FF5263]/35 bg-[#FF5263]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF5263] hover:bg-[#FF5263]/20 sm:inline-flex"
          >
            <Radio className="h-3 w-3 animate-live-dot" />
            Demo Feed Live
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const next = !soundEnabled;
            if (next) setAudioUnlocked(true);
            updatePreference('soundEnabled', next);
          }}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute match sounds' : 'Enable match sounds'}
          title={soundEnabled ? 'Sound on (click to mute)' : 'Sound off (click to enable)'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
            soundEnabled
              ? 'border-[#35D0A0]/45 bg-[#35D0A0]/12 text-[#35D0A0]'
              : 'border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA]'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        </button>
        <ThemeSwitcher compact />
        {offline && (
          <span className="inline-flex items-center gap-1 rounded-md border border-[#FFB84D]/40 bg-[#FFB84D]/10 px-2 py-1 text-[11px] font-semibold text-[#FFB84D]">
            <WifiOff className="h-3 w-3" /> Offline
          </span>
        )}

        <button
          type="button"
          onClick={toggleAlerts}
          title={alertsEnabled ? 'Wicket alerts enabled' : 'Enable browser wicket alerts'}
          aria-label={alertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
            alertsEnabled
              ? 'border-[#35D0A0]/45 bg-[#35D0A0]/12 text-[#35D0A0]'
              : 'border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA]'
          }`}
        >
          {alertsEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
        </button>

        {user ? (
          <>
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-lg border border-[#223044] bg-[#151E2B] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#B6F23A]/45 transition"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#B6F23A]/15 text-[#B6F23A]">
                <User className="h-3 w-3" />
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {user.displayName || user.name}
              </span>
              {user.role === 'ADMIN' && (
                <span className="hidden rounded bg-[#F5C451]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#F5C451] sm:inline">
                  ADMIN
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="Logout"
              title="Logout"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:border-[#FF5263]/50 hover:text-[#FF5263] transition"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              to="/login"
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#98A3B3] hover:text-[#F5F7FA]"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="rounded-lg bg-[#B6F23A] px-3 py-1.5 text-xs font-bold text-[#080B12] hover:opacity-90 transition"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
