import { usePreferencesStore } from '../store/preferencesStore';

export function triggerHaptic(kind) {
  try {
    const { hapticsEnabled } = usePreferencesStore.getState();
    if (!hapticsEnabled) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    if (kind === 'WICKET') {
      navigator.vibrate([40, 35, 70]);
      return true;
    }
    if (kind === 'SIX') {
      navigator.vibrate([25, 25, 35]);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
