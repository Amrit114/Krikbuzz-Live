import { describe, expect, it } from 'vitest';
import {
  classifyBallMoment,
  computePredictionStreak,
  evaluateEffectGate,
  getMomentDuration,
  getMomentPriority,
  summarizeReplayedBalls,
} from '../tokens';

describe('classifyBallMoment', () => {
  it('maps deliveries symbolically without inferring shot direction or dismissal type', () => {
    expect(classifyBallMoment({ wicket: true, batterRuns: 0, extraType: 'NONE' })).toBe('WICKET');
    expect(classifyBallMoment({ wicket: false, batterRuns: 6, extraType: 'NONE' })).toBe('SIX');
    expect(classifyBallMoment({ wicket: false, batterRuns: 4, extraType: 'NONE' })).toBe('FOUR');
    expect(classifyBallMoment({ wicket: false, batterRuns: 1, extraType: 'NONE' })).toBe('RUN');
    expect(classifyBallMoment({ wicket: false, batterRuns: 2, extraType: 'NONE' })).toBe('RUN');
    expect(classifyBallMoment({ wicket: false, batterRuns: 3, extraType: 'NONE' })).toBe('RUN');
    expect(classifyBallMoment({ wicket: false, batterRuns: 0, extraType: 'NONE' })).toBe('DOT');
    expect(classifyBallMoment({ wicket: false, batterRuns: 0, extraType: 'WIDE' })).toBe('EXTRA');
    expect(classifyBallMoment({ wicket: false, batterRuns: 4, extraType: 'NO_BALL' })).toBe('EXTRA');
  });

  it('keeps every ball effect duration strictly under the 3000 ms simulator cadence', () => {
    for (const k of ['DOT', 'RUN', 'FOUR', 'SIX', 'WICKET', 'EXTRA', 'OVER_COMPLETE']) {
      expect(getMomentDuration(k)).toBeLessThan(3000);
    }
  });
});

describe('evaluateEffectGate (dedupe, priority, replay suppression)', () => {
  it('suppresses replayed history and events before sync_complete', () => {
    expect(evaluateEffectGate({ kind: 'SIX', seq: 5, syncComplete: false }).allow).toBe(false);
    expect(evaluateEffectGate({ kind: 'SIX', seq: 5, syncComplete: true, replayed: true }).allow).toBe(false);
    expect(evaluateEffectGate({ kind: 'SIX', seq: 5, syncComplete: true, replayed: false }).allow).toBe(true);
  });

  it('deduplicates strictly by seq', () => {
    const seen = new Set([42]);
    expect(evaluateEffectGate({ kind: 'FOUR', seq: 42, syncComplete: true, animatedSeqs: seen }).allow).toBe(false);
    expect(evaluateEffectGate({ kind: 'FOUR', seq: 43, syncComplete: true, animatedSeqs: seen }).allow).toBe(true);
  });

  it('enforces priority order result > wicket > six > four > extra > run/dot', () => {
    expect(getMomentPriority('MATCH_RESULT')).toBeGreaterThan(getMomentPriority('WICKET'));
    expect(getMomentPriority('WICKET')).toBeGreaterThan(getMomentPriority('SIX'));
    expect(getMomentPriority('SIX')).toBeGreaterThan(getMomentPriority('FOUR'));
    expect(getMomentPriority('FOUR')).toBeGreaterThan(getMomentPriority('OVER_COMPLETE'));
    expect(getMomentPriority('OVER_COMPLETE')).toBeGreaterThan(getMomentPriority('EXTRA'));
    expect(getMomentPriority('EXTRA')).toBeGreaterThan(getMomentPriority('RUN'));

    expect(
      evaluateEffectGate({
        kind: 'FOUR',
        seq: 10,
        syncComplete: true,
        activePriority: getMomentPriority('WICKET'),
      }).allow
    ).toBe(false);

    expect(
      evaluateEffectGate({
        kind: 'WICKET',
        seq: 11,
        syncComplete: true,
        activePriority: getMomentPriority('FOUR'),
      }).allow
    ).toBe(true);
  });

  it('suppresses effects when tab is hidden', () => {
    expect(evaluateEffectGate({ kind: 'SIX', seq: 9, syncComplete: true, tabHidden: true }).allow).toBe(false);
  });
});

describe('summarizeReplayedBalls & computePredictionStreak', () => {
  it('summarizes missed balls accurately for Since You Left banner', () => {
    const summary = summarizeReplayedBalls([
      { runs: 4, batterRuns: 4, wicket: false },
      { runs: 0, batterRuns: 0, wicket: true },
      { runs: 6, batterRuns: 6, wicket: false },
      { runs: 1, batterRuns: 1, wicket: false },
    ]);
    expect(summary).toEqual({ count: 4, runs: 11, wickets: 1, boundaries: 2 });
    expect(summarizeReplayedBalls([])).toBeNull();
  });

  it('computes consecutive scoring prediction streak from chronological history', () => {
    expect(
      computePredictionStreak([
        { innings: 1, over: 1, status: 'SCORED', points: 10 },
        { innings: 1, over: 2, status: 'SCORED', points: 0 },
        { innings: 1, over: 3, status: 'SCORED', points: 3 },
        { innings: 1, over: 4, status: 'SCORED', points: 10 },
        { innings: 1, over: 5, status: 'LOCKED', points: 0 },
      ])
    ).toBe(2);
    expect(computePredictionStreak([])).toBe(0);
  });
});
