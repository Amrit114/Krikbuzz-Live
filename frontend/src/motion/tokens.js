/**
 * Central motion tokens & pure deterministic match-moment classification helpers.
 * All ball effects finish within the default 3,000 ms simulator cadence.
 */

export const DURATIONS_MS = {
  DOT: 500,
  RUN: 600,
  FOUR: 1400,
  SIX: 2000,
  WICKET: 1800,
  EXTRA: 400,
  OVER_COMPLETE: 900,
  MATCH_RESULT: 2500,
  TOAST: 2200,
};

export const FREEZE_MS = {
  SIX: 80,
  WICKET: 120,
};

export const SPRINGS = {
  ui: { type: 'spring', stiffness: 420, damping: 32, mass: 0.9 },
  card: { type: 'spring', stiffness: 320, damping: 28, mass: 1 },
  pill: { type: 'spring', stiffness: 520, damping: 36, mass: 0.7 },
};

export const EASINGS = {
  gravity: [0.55, 0.055, 0.675, 0.19],
  launch: [0.12, 0.85, 0.35, 1],
  broadcast: [0.22, 1, 0.36, 1],
};

export const PRIORITY = {
  MATCH_RESULT: 7,
  INNINGS_BREAK: 6,
  WICKET: 5,
  SIX: 4,
  FOUR: 3,
  OVER_COMPLETE: 2,
  EXTRA: 1,
  RUN: 0,
  DOT: 0,
};

export const SOUND_PATHS = {
  BAT_HIT: '/sounds/bat-hit.wav',
  CROWD_FOUR: '/sounds/crowd-four.wav',
  CROWD_SIX: '/sounds/crowd-six.wav',
  WICKET: '/sounds/wicket.wav',
  LOCK: '/sounds/lock.wav',
  POINTS: '/sounds/points.wav',
};

/**
 * Pure mapper from a backend `ball` event to a symbolic motion moment.
 * Never infers shot direction or dismissal type.
 */
export function classifyBallMoment(ev) {
  if (!ev) return null;
  if (ev.wicket) return 'WICKET';
  const extraType = String(ev.extraType || 'NONE').toUpperCase();
  if (extraType !== 'NONE') return 'EXTRA';
  const batterRuns = Number(ev.batterRuns ?? 0);
  if (batterRuns === 6) return 'SIX';
  if (batterRuns === 4) return 'FOUR';
  if (batterRuns >= 1 && batterRuns <= 3) return 'RUN';
  return 'DOT';
}

export function extraBadgeLabel(ev) {
  const extraType = String(ev?.extraType || '').toUpperCase();
  if (extraType === 'WIDE') return 'Wide';
  if (extraType === 'NO_BALL') return 'No Ball';
  if (extraType === 'BYE') return 'Bye';
  if (extraType === 'LEG_BYE') return 'Leg Bye';
  return 'Extra';
}

export function getMomentPriority(kind) {
  return PRIORITY[kind] ?? 0;
}

export function getMomentDuration(kind) {
  return DURATIONS_MS[kind] ?? 600;
}

/**
 * Pure decision gate enforcing replay suppression, dedupe, priority preemption,
 * tab visibility, and initial-load protection.
 */
export function evaluateEffectGate({
  kind,
  seq = null,
  replayed = false,
  syncComplete = false,
  tabHidden = false,
  animatedSeqs = new Set(),
  activePriority = -1,
  force = false,
}) {
  if (!kind) return { allow: false, reason: 'NO_KIND' };
  if (tabHidden) return { allow: false, reason: 'TAB_HIDDEN' };
  if (!force) {
    if (replayed) return { allow: false, reason: 'REPLAYED_FLAG' };
    if (!syncComplete) return { allow: false, reason: 'BEFORE_SYNC_COMPLETE' };
    if (seq != null && animatedSeqs.has(Number(seq))) {
      return { allow: false, reason: 'DUPLICATE_SEQ' };
    }
    const nextPriority = getMomentPriority(kind);
    if (activePriority > nextPriority) {
      return { allow: false, reason: 'LOWER_PRIORITY' };
    }
  }
  return { allow: true, reason: 'OK' };
}

/**
 * Builds a single calm "Since you left" summary from replayed deliveries.
 */
export function summarizeReplayedBalls(replayedBalls = []) {
  if (!Array.isArray(replayedBalls) || replayedBalls.length === 0) return null;
  let runs = 0;
  let wickets = 0;
  let boundaries = 0;
  for (const b of replayedBalls) {
    runs += Number(b?.runs ?? b?.totalRuns ?? 0);
    if (b?.wicket) wickets += 1;
    if (Number(b?.batterRuns ?? 0) === 4 || Number(b?.batterRuns ?? 0) === 6) {
      boundaries += 1;
    }
  }
  return {
    count: replayedBalls.length,
    runs,
    wickets,
    boundaries,
  };
}

/**
 * Computes consecutive scoring prediction streak from prediction history.
 * Pure, deterministic, never fabricates missing records.
 */
export function computePredictionStreak(predictions = []) {
  if (!Array.isArray(predictions) || predictions.length === 0) return 0;
  const scored = predictions
    .filter((p) => p && p.status === 'SCORED')
    .sort((a, b) => {
      const innDiff = Number(a.innings ?? 0) - Number(b.innings ?? 0);
      if (innDiff !== 0) return innDiff;
      return Number(a.over ?? 0) - Number(b.over ?? 0);
    });
  let streak = 0;
  for (let i = scored.length - 1; i >= 0; i -= 1) {
    if (Number(scored[i].points ?? 0) > 0) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}
