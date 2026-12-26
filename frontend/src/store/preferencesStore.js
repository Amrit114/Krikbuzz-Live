import { create } from 'zustand';

export const THEMES = [
  {
    id: 'stadium-dark',
    name: 'Stadium Dark',
    description: 'Deep charcoal & cricket green broadcast',
    swatches: ['#080B12', '#151E2B', '#B6F23A', '#35D0A0'],
  },
  {
    id: 'classic-light',
    name: 'Classic Light',
    description: 'Clean white editorial scoreboard',
    swatches: ['#F3F6FA', '#FFFFFF', '#15803D', '#0D9488'],
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    description: 'Dark tech with electric blue & mint',
    swatches: ['#050814', '#0E1529', '#38BDF8', '#22E58B'],
  },
  {
    id: 'royal-cricket',
    name: 'Royal Cricket',
    description: 'Deep club navy with heritage gold',
    swatches: ['#090E1E', '#131C38', '#F5C451', '#35D0A0'],
  },
];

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
    document.documentElement.setAttribute('data-theme', themeId);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', themeId === 'classic-light' ? '#F3F6FA' : '#080B12');
    }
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
