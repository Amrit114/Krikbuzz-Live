import { create } from 'zustand';

export const THEMES = [
  {
    id: 'stadium-dark',
    name: 'Stadium Dark',
    description: 'Deep charcoal & cricket green broadcast',
    swatches: ['#080D18', '#121D30', '#B6F23A', '#25C58B'],
    bgImage: '/images/bg-stadium-dark.webp',
  },
  {
    id: 'classic-light',
    name: 'Classic Light',
    description: 'Clean white editorial scoreboard',
    swatches: ['#F3F6FA', '#FFFFFF', '#15803D', '#0D9488'],
    bgImage: '/images/bg-classic-light.webp',
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    description: 'Dark tech with electric blue & mint',
    swatches: ['#050814', '#0E1529', '#38BDF8', '#22E58B'],
    bgImage: '/images/bg-midnight-neon.webp',
  },
  {
    id: 'royal-cricket',
    name: 'Royal Cricket',
    description: 'Deep club navy with heritage gold',
    swatches: ['#090E1E', '#131C38', '#F5C451', '#35D0A0'],
    bgImage: '/images/bg-royal-cricket.webp',
  },
];

function lazyPreloadThemeBg(themeId) {
  if (typeof document === 'undefined') return;
  const entry = THEMES.find((t) => t.id === themeId);
  if (!entry) return;
  if (document.querySelector(`link[data-kb-bg-preload="${themeId}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = entry.bgImage;
  link.setAttribute('data-kb-bg-preload', themeId);
  document.head.appendChild(link);
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem('krikbuzz_preferences');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function applyTheme(themeId) {
  if (typeof document !== 'undefined') {
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'stadium-dark';
    document.documentElement.setAttribute('data-theme', valid);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', valid === 'classic-light' ? '#F3F6FA' : '#080D18');
    }
    lazyPreloadThemeBg(valid);
  }
}

const saved = loadPrefs();
const initialTheme =
  localStorage.getItem('krikbuzz_theme') ||
  saved.theme ||
  (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'classic-light'
    : 'stadium-dark');

applyTheme(initialTheme);

export const usePreferencesStore = create((set, get) => ({
  theme: initialTheme,
  celebrationsEnabled: saved.celebrationsEnabled ?? true,
  motionEnabled: saved.motionEnabled ?? true,
  soundEnabled: saved.soundEnabled ?? false,
  preferredTeam: saved.preferredTeam ?? '',
  preferredFormat: saved.preferredFormat ?? 'T20',

  persist: (next) => {
    localStorage.setItem('krikbuzz_theme', next.theme);
    localStorage.setItem(
      'krikbuzz_preferences',
      JSON.stringify({
        theme: next.theme,
        celebrationsEnabled: next.celebrationsEnabled,
        motionEnabled: next.motionEnabled,
        soundEnabled: next.soundEnabled,
        preferredTeam: next.preferredTeam,
        preferredFormat: next.preferredFormat,
      })
    );
  },

  setTheme: (theme) => {
    applyTheme(theme);
    const next = { ...get(), theme };
    set({ theme });
    get().persist(next);
  },

  updatePreference: (key, value) => {
    const next = { ...get(), [key]: value };
    set({ [key]: value });
    get().persist(next);
  },
}));
