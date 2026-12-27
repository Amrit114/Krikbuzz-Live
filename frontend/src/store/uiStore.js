import { create } from 'zustand';

/**
 * Lightweight transient UI focus state so match celebration overlays collapse
 * into small non-intrusive toasts while a fan is typing in chat or taking a quiz.
 */
export const useUiStore = create((set) => ({
  isComposingText: false,
  isTakingQuiz: false,
  audioUnlocked: false,

  setComposingText: (val) => set({ isComposingText: Boolean(val) }),
  setTakingQuiz: (val) => set({ isTakingQuiz: Boolean(val) }),
  setAudioUnlocked: (val) => set({ audioUnlocked: Boolean(val) }),
}));
