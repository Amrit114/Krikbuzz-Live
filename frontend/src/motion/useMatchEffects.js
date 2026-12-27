import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferencesStore } from '../store/preferencesStore';
import { useUiStore } from '../store/uiStore';
import {
  classifyBallMoment,
  evaluateEffectGate,
  extraBadgeLabel,
  getMomentDuration,
  getMomentPriority,
  summarizeReplayedBalls,
} from './tokens';
import { disposeAudioCache, playSound } from './soundEngine';
import { triggerHaptic } from './haptics';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

export function useMatchEffects() {
  const effectsLevel = usePreferencesStore((s) => s.effectsLevel);
  const isComposingText = useUiStore((s) => s.isComposingText);
  const isTakingQuiz = useUiStore((s) => s.isTakingQuiz);

  const [activeEffect, setActiveEffect] = useState(null);
  const [inningsBreak, setInningsBreak] = useState(null);
  const [sinceYouLeft, setSinceYouLeft] = useState(null);
  const [announcement, setAnnouncement] = useState('');

  const syncCompleteRef = useRef(false);
  const hasConnectedOnceRef = useRef(false);
  const replayedBufferRef = useRef([]);
  const animatedSeqsRef = useRef(new Set());
  const activePriorityRef = useRef(-1);
  const tokenRef = useRef(0);
  const timerRef = useRef(null);
  const stateRef = useRef({ effectsLevel, isComposingText, isTakingQuiz });

  useEffect(() => {
    stateRef.current = { effectsLevel, isComposingText, isTakingQuiz };
  }, [effectsLevel, isComposingText, isTakingQuiz]);

  const dismissEffect = useCallback(() => {
    clearTimeout(timerRef.current);
    activePriorityRef.current = -1;
    setActiveEffect(null);
  }, []);

  const dismissInningsBreak = useCallback(() => setInningsBreak(null), []);
  const dismissSinceYouLeft = useCallback(() => setSinceYouLeft(null), []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) dismissEffect();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(timerRef.current);
      disposeAudioCache();
    };
  }, [dismissEffect]);

  const resetForStream = useCallback(
    (initialSeq = 0) => {
      syncCompleteRef.current = false;
      hasConnectedOnceRef.current = false;
      replayedBufferRef.current = [];
      animatedSeqsRef.current.clear();
      if (initialSeq > 0) animatedSeqsRef.current.add(Number(initialSeq));
      setSinceYouLeft(null);
      setInningsBreak(null);
      dismissEffect();
    },
    [dismissEffect]
  );

  const handleStatusChange = useCallback((status) => {
    if (status === 'connecting' || status === 'reconnecting') {
      syncCompleteRef.current = false;
      replayedBufferRef.current = [];
    }
  }, []);

  const handleSyncComplete = useCallback((ev) => {
    const boundarySeq = Number(ev?.boundarySeq || 0);
    if (boundarySeq > 0) animatedSeqsRef.current.add(boundarySeq);
    const missed = replayedBufferRef.current;
    if (hasConnectedOnceRef.current && missed.length > 0) {
      setSinceYouLeft(summarizeReplayedBalls(missed));
    }
    replayedBufferRef.current = [];
    hasConnectedOnceRef.current = true;
    syncCompleteRef.current = true;
  }, []);

  const fireEffect = useCallback((kind, payload = {}, { force = false } = {}) => {
    const seq = payload.seq != null ? Number(payload.seq) : null;
    const gate = evaluateEffectGate({
      kind,
      seq,
      replayed: Boolean(payload.replayed),
      syncComplete: syncCompleteRef.current,
      tabHidden: typeof document !== 'undefined' ? document.hidden : false,
      animatedSeqs: animatedSeqsRef.current,
      activePriority: activePriorityRef.current,
      force,
    });
    if (!gate.allow) return false;

    if (seq != null && !force) {
      animatedSeqsRef.current.add(seq);
      if (animatedSeqsRef.current.size > 2000) {
        const first = animatedSeqsRef.current.values().next().value;
        animatedSeqsRef.current.delete(first);
      }
    }

    const { effectsLevel: level, isComposingText: typing, isTakingQuiz: quiz } = stateRef.current;
    const reduced = prefersReducedMotion();
    const toastMode = typing || quiz;
    const effectiveMode =
      level === 'off' || reduced ? 'static' : toastMode ? 'toast' : level === 'lite' ? 'lite' : 'full';

    clearTimeout(timerRef.current);
    const id = ++tokenRef.current;
    const duration = getMomentDuration(kind);
    activePriorityRef.current = getMomentPriority(kind);

    setActiveEffect({
      id,
      kind,
      mode: effectiveMode,
      duration,
      title: payload.title || kind,
      subtitle: payload.subtitle || '',
      label: payload.label || kind,
      chips: payload.chips || null,
      scoreText: payload.scoreText || null,
      resultText: payload.resultText || null,
      matchKey: payload.matchKey || null,
    });

    if (payload.announcement) {
      setAnnouncement(payload.announcement);
    }

    // Audio & haptics only on real live moments (or manual dev trigger), never on off/reduced
    if (!reduced) {
      if (kind === 'FOUR') {
        playSound('BAT_HIT');
        setTimeout(() => playSound('CROWD_FOUR'), 160);
      } else if (kind === 'SIX') {
        playSound('BAT_HIT');
        setTimeout(() => playSound('CROWD_SIX'), 180);
        triggerHaptic('SIX');
      } else if (kind === 'WICKET') {
        playSound('WICKET');
        triggerHaptic('WICKET');
      }
    }

    timerRef.current = setTimeout(() => {
      if (tokenRef.current === id) {
        activePriorityRef.current = -1;
        setActiveEffect(null);
      }
    }, duration);
    return true;
  }, []);

  const handleBallEvent = useCallback(
    (ev, recentOverChips = null) => {
      if (!ev) return false;
      if (ev.replayed || !syncCompleteRef.current) {
        if (ev.replayed && hasConnectedOnceRef.current) {
          replayedBufferRef.current.push(ev);
        }
        return false;
      }

      const kind = classifyBallMoment(ev);
      const label = kind === 'EXTRA' ? extraBadgeLabel(ev) : kind;
      const announcementText = `${ev.totalRuns ?? 0} for ${ev.wickets ?? 0} after ${ev.overs ?? '0.0'} overs. ${label}.`;

      const fired = fireEffect(kind, {
        seq: ev.seq ?? ev.sequenceNo,
        replayed: ev.replayed,
        label,
        title: `${ev.totalRuns ?? 0}/${ev.wickets ?? 0} (${ev.overs ?? '0.0'})`,
        subtitle:
          kind === 'WICKET'
            ? 'Wicket fallen'
            : kind === 'SIX'
            ? 'Six runs'
            : kind === 'FOUR'
            ? 'Four runs'
            : '',
        announcement: announcementText,
      });

      // Trigger Over Complete only if 6th legal ball and full over chips exist
      if (
        ev.legalDelivery &&
        Number(ev.legalBalls) > 0 &&
        Number(ev.legalBalls) % 6 === 0 &&
        Array.isArray(recentOverChips) &&
        recentOverChips.length >= 6
      ) {
        const delayMs = kind === 'WICKET' || kind === 'SIX' || kind === 'FOUR' ? 1900 : 750;
        const overRuns = recentOverChips.reduce((s, b) => s + Number(b?.runs ?? b?.totalRuns ?? 0), 0);
        const overNo = Math.floor(Number(ev.legalBalls) / 6);
        setTimeout(() => {
          fireEffect('OVER_COMPLETE', {
            seq: null,
            label: `Over ${overNo} Complete`,
            title: `${overRuns} runs`,
            chips: recentOverChips.slice(0, 6),
            announcement: `Over ${overNo} complete, ${overRuns} runs scored.`,
          });
        }, Math.min(delayMs, 2000));
      }

      return fired;
    },
    [fireEffect]
  );

  const showInningsBreak = useCallback((info) => {
    setInningsBreak(info);
    setAnnouncement(`Innings break. ${info?.scoreText || ''} ${info?.targetText || ''}`);
  }, []);

  const showMatchResult = useCallback(
    (info) => {
      fireEffect(
        'MATCH_RESULT',
        {
          label: 'Match Complete',
          title: info?.resultText || 'Match Complete',
          subtitle: info?.matchTitle || '',
          matchKey: info?.matchKey || 'demo',
          announcement: `Match complete. ${info?.resultText || ''}`,
        },
        { force: true }
      );
    },
    [fireEffect]
  );

  return {
    activeEffect,
    inningsBreak,
    sinceYouLeft,
    announcement,
    resetForStream,
    handleStatusChange,
    handleSyncComplete,
    handleBallEvent,
    showInningsBreak,
    showMatchResult,
    dismissEffect,
    dismissInningsBreak,
    dismissSinceYouLeft,
    triggerManual: (kind, overrides = {}) =>
      fireEffect(
        kind,
        {
          label: overrides.label || kind,
          title: overrides.title || kind,
          subtitle: overrides.subtitle || 'Dev preview',
          chips: overrides.chips || null,
          matchKey: overrides.matchKey || 'demo',
          announcement: `Preview ${kind}`,
        },
        { force: true }
      ),
    triggerSinceYouLeftPreview: () =>
      setSinceYouLeft({ count: 4, runs: 13, wickets: 1, boundaries: 2 }),
  };
}
