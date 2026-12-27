import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import TopHeader from './TopHeader';
import MobileNavigation from './MobileNavigation';

export default function AppShell({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  return (
    <div className="relative flex min-h-screen text-[#F5F7FA]">
      {/* Fixed full-screen floodlit stadium backdrop + WCAG contrast overlay */}
      <div className="kb-stadium-backdrop" aria-hidden="true" />
      <div className="kb-stadium-overlay" aria-hidden="true" />

      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        <AppSidebar />
      </div>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#080B12]/75"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-drawer-in relative z-10 h-full w-64 max-w-[82vw]">
            <AppSidebar onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:pl-60">
        <TopHeader
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        />
        <main className="min-w-0 flex-1 pb-20 lg:pb-8">
          <div key={location.pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
        <footer className="hidden border-t border-[#1B2534] bg-[var(--kb-header-bg)] px-6 py-4 text-center text-[11px] text-[#687386] lg:block">
          Krikbuzz Live · Authoritative PostgreSQL Scoring · Synchronized WebSocket Replay · Grounded AI Match Intelligence
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNavigation />
    </div>
  );
}
