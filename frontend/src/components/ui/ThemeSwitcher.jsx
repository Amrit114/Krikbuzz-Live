import React from 'react';
import { Palette } from 'lucide-react';
import { THEMES, usePreferencesStore } from '../../store/preferencesStore';

export default function ThemeSwitcher({ compact = false }) {
  const { theme, setTheme } = usePreferencesStore();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (compact) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Switch color theme"
          title="Switch theme"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA] transition"
        >
          <Palette className="h-3.5 w-3.5" />
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div
              role="menu"
              aria-label="Select theme"
              className="animate-dialog-in absolute right-0 top-10 z-50 w-64 rounded-xl border border-[#223044] bg-[#151E2B] p-2 shadow-xl"
            >
              <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#687386]">
                Appearance Theme
              </div>
              <div className="space-y-1">
                {THEMES.map((t) => {
                  const active = t.id === theme;
                  return (
                    <button
                      key={t.id}
                      role="menuitem"
                      onClick={() => {
                        setTheme(t.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                        active
                          ? 'bg-[#1B2635] ring-1 ring-inset ring-[var(--kb-accent)]'
                          : 'hover:bg-[#101722]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F5F7FA]">{t.name}</div>
                        <div className="truncate text-[10px] text-[#687386]">{t.description}</div>
                      </div>
                      <div className="flex shrink-0 -space-x-1">
                        {t.swatches.map((hex) => (
                          <span
                            key={hex}
                            style={{ backgroundColor: hex }}
                            className="h-4 w-4 rounded-full border border-black/30"
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {THEMES.map((t) => {
        const active = t.id === theme;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            className={`rounded-xl border p-3.5 text-left transition ${
              active
                ? 'border-[var(--kb-accent)] bg-[#1B2635]'
                : 'border-[#223044] bg-[#101722] hover:border-[var(--kb-accent-2)]'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex gap-1">
                {t.swatches.map((hex) => (
                  <span
                    key={hex}
                    style={{ backgroundColor: hex }}
                    className="h-4 w-4 rounded-full border border-black/25"
                  />
                ))}
              </div>
              {active && (
                <span className="rounded bg-[#B6F23A] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#080B12]">
                  Active
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-[#F5F7FA]">{t.name}</div>
            <div className="mt-0.5 text-[11px] text-[#687386]">{t.description}</div>
          </button>
        );
      })}
    </div>
  );
}
