import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferencesStore } from '../store/preferencesStore';

const PRIORITY = {
  WICKET: 4,
  SIX: 3,
  FOUR: 2,
  WD: 1,
  NB: 1,
  BYE: 1,
  LB: 1,
  EXTRA: 1,
  DELIVERY: 0,
};

export const EFFECT_DURATIONS = {
  WICKET: 1600,
  SIX: 1800,
  FOUR: 1200,
  WD: 400,
  NB: 400,
  BYE: 400,
  LB: 400,
  EXTRA: 400,
  DELIVERY: 600,
};

export function classifyAnimationKind(ev) {
  if (!ev) return null;
  if (ev.wicket) return 'WICKET';
  const extraType = String(ev.extraType || 'NONE').toUpperCase();
  if (extraType === 'WIDE') return 'WD';
  if (extraType === 'NO_BALL') return 'NB';
  if (extraType === 'BYE') return 'BYE';
  if (extraType === 'LEG_BYE') return 'LB';
  if (extraType !== 'NONE') return 'EXTRA';
  const batterRuns = Number(ev.batterRuns ?? 0);
  if (batterRuns === 6) return 'SIX';
  if (batterRuns === 4) return 'FOUR';
  if (batterRuns >= 0 && batterRuns <= 3) return 'DELIVERY';
  return 'DELIVERY';
}

export function useCricketEventAnimator() {
  const { celebrationsEnabled, motionEnabled } = usePreferencesStore();
  const [activeEffect, setActiveEffect] = useState(null);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  const syncCompleteRef = useRef(false);
  const animatedSeqsRef = useRef(new Set());
  const timerRef = useRef(null);
  const activePriorityRef = useRef(-1);
  const tokenRef = useRef(0);
  const prefsRef = useRef({ celebrationsEnabled, motionEnabled });

  useEffect(() => {
    prefsRef.current = { celebrationsEnabled, motionEnabled };
  }, [celebrationsEnabled, motionEnabled]);

  const cancelEffect = useCallback(() => {
    clearTimeout(timerRef.current);
    activePriorityRef.current = -1;
    setActiveEffect(null);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      setTabHidden(hidden);
      if (hidden) cancelEffect();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(timerRef.current);
    };
  }, [cancelEffect]);

  const resetForStream = useCallback((initialSeq = 0) => {
    syncCompleteRef.current = false;
    animatedSeqsRef.current.clear();
    if (initialSeq > 0) {
      animatedSeqsRef.current.add(Number(initialSeq));
    }
    cancelEffect();
  }, [cancelEffect]);

  const markSyncing = useCallback(() => {
    syncCompleteRef.current = false;
  }, []);

  const markSyncComplete = useCallback((boundarySeq = 0) => {
    if (boundarySeq > 0) {
      animatedSeqsRef.current.add(Number(boundarySeq));
    }
    syncCompleteRef.current = true;
  }, []);

  const playEvent = useCallback((kind, meta = {}, { force = false } = {}) => {
    if (!kind) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (!force && !syncCompleteRef.current) return false;

    const seq = meta.seq != null ? Number(meta.seq) : null;
    if (!force && seq != null) {
      if (animatedSeqsRef.current.has(seq)) return false;
      animatedSeqsRef.current.add(seq);
      if (animatedSeqsRef.current.size > 2000) {
        const first = animatedSeqsRef.current.values().next().value;
        animatedSeqsRef.current.delete(first);
      }
    }

    const nextPriority = PRIORITY[kind] ?? 0;
    // Cancel older unfinished effect; only suppress if strictly lower priority than current active moment
    if (activePriorityRef.current > nextPriority && !force) {
      return false;
    }

    clearTimeout(timerRef.current);
    const id = ++tokenRef.current;
    const duration = EFFECT_DURATIONS[kind] ?? 600;
    const { celebrationsEnabled: celebOn, motionEnabled: motionOn } = prefsRef.current;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!celebOn && kind !== 'DELIVERY') return false;

    activePriorityRef.current = nextPriority;
    setActiveEffect({
      id,
      seq,
      kind,
      title: meta.title || '',
      subtitle: meta.subtitle || '',
      label: meta.label || '',
      staticOnly: reduced || !motionOn,
      duration,
    });

    timerRef.current = setTimeout(() => {
      if (tokenRef.current === id) {
        activePriorityRef.current = -1;
        setActiveEffect(null);
      }
    }, duration);
    return true;
  }, []);

  const triggerBall = useCallback((ev, meta = {}) => {
    if (!ev || ev.replayed) return false;
    const kind = classifyAnimationKind(ev);
    return playEvent(kind, {
      seq: ev.seq ?? ev.sequenceNo,
      title: meta.title || `${ev.totalRuns}/${ev.wickets} (${ev.overs})`,
      subtitle: meta.subtitle || '',
      label: kind,
    });
  }, [playEvent]);

  return {
    activeEffect,
    tabHidden,
    resetForStream,
    markSyncing,
    markSyncComplete,
    triggerBall,
    triggerManual: (kind, label) =>
      playEvent(kind, { seq: null, title: label || kind, subtitle: 'Dev preview' }, { force: true }),
    cancelEffect,
  };
}
