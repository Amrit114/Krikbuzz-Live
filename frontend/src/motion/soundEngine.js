import { usePreferencesStore } from '../store/preferencesStore';
import { useUiStore } from '../store/uiStore';
import { SOUND_PATHS } from './tokens';

const audioCache = new Map();
const missingPaths = new Set();

function loadAudio(path) {
  if (typeof Audio === 'undefined' || !path || missingPaths.has(path)) return null;
  if (audioCache.has(path)) return audioCache.get(path);
  try {
    const audio = new Audio(path);
    audio.preload = 'auto';
    audio.volume = 0.55;
    audio.addEventListener(
      'error',
      () => {
        missingPaths.add(path);
        audioCache.delete(path);
      },
      { once: true }
    );
    audioCache.set(path, audio);
    return audio;
  } catch {
    return null;
  }
}

/**
 * Plays a lazy-loaded WAV sound ONLY when soundEnabled is true AND audio was
 * unlocked by an explicit user gesture. Gracefully skips missing audio files.
 */
export function playSound(soundKey) {
  try {
    const { soundEnabled } = usePreferencesStore.getState();
    const { audioUnlocked } = useUiStore.getState();
    if (!soundEnabled || !audioUnlocked) return false;
    const path = SOUND_PATHS[soundKey];
    if (!path) return false;
    const audio = loadAudio(path);
    if (!audio) return false;
    audio.currentTime = 0;
    audio.play().catch(() => {
      // Autoplay/missing file silently ignored
    });
    return true;
  } catch {
    return false;
  }
}

export function disposeAudioCache() {
  audioCache.forEach((audio) => {
    try {
      audio.pause();
      audio.src = '';
    } catch {
      // Ignore cleanup error
    }
  });
  audioCache.clear();
}
