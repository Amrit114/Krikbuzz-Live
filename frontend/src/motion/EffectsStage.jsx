import React, { Suspense, lazy } from 'react';
import EffectsErrorBoundary from './EffectsErrorBoundary';
import InningsBreakCard from './effects/InningsBreakCard';

const DotBallEffect = lazy(() => import('./effects/DotBallEffect'));
const RunBallEffect = lazy(() => import('./effects/RunBallEffect'));
const FourEffect = lazy(() => import('./effects/FourEffect'));
const SixEffect = lazy(() => import('./effects/SixEffect'));
const WicketEffect = lazy(() => import('./effects/WicketEffect'));
const ExtraBadgeEffect = lazy(() => import('./effects/ExtraBadgeEffect'));
const OverCompleteEffect = lazy(() => import('./effects/OverCompleteEffect'));
const MatchResultEffect = lazy(() => import('./effects/MatchResultEffect'));

function StaticOrToastBadge({ effect }) {
  const tone =
    effect.kind === 'WICKET'
      ? 'border-[#FF4545] bg-[#FF4545] text-white'
      : effect.kind === 'SIX'
      ? 'border-[#F6C453] bg-[#F6C453] text-[#080D18]'
      : effect.kind === 'FOUR'
      ? 'border-[#25C58B] bg-[#25C58B] text-[#080D18]'
      : effect.kind === 'EXTRA'
      ? 'border-[#FFB84D]/70 bg-[#0D1424]/95 text-[#FFB84D]'
      : 'border-[#23334B] bg-[#0D1424]/95 text-[#F5F7FC]';

  return (
    <div
      className={`rounded-lg border px-3.5 py-2 font-display text-xs font-extrabold uppercase tracking-wider shadow-xl ${tone}`}
    >
      {effect.label || effect.kind}
      {effect.title && effect.kind !== 'EXTRA' ? (
        <span className="ml-2 font-mono-num font-bold opacity-85">{effect.title}</span>
      ) : null}
    </div>
  );
}

/**
 * Single overlay stage for all live match moments.
 * - Never blocks clicks/typing (pointer-events: none wrapper)
 * - Active effect can be skipped by tapping it directly
 * - Wrapped in EffectsErrorBoundary so an effect error never breaks the score
 */
function StageInner({ activeEffect, inningsBreak, announcement, onSkip, onDismissInningsBreak }) {
  return (
    <>
      {/* Polite screen-reader announcer for live deliveries & milestones */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Dismissible Innings Break card */}
      <InningsBreakCard info={inningsBreak} onDismiss={onDismissInningsBreak} />

      {/* Active transient moment */}
      {activeEffect && (
        <div
          key={activeEffect.id}
          onClick={onSkip}
          role="presentation"
          className="pointer-events-none fixed bottom-24 right-4 z-50 lg:bottom-6"
        >
          <div className="pointer-events-auto cursor-pointer" title="Tap to skip">
            <Suspense fallback={null}>
              {activeEffect.mode === 'static' || activeEffect.mode === 'toast' ? (
                <StaticOrToastBadge effect={activeEffect} />
              ) : activeEffect.kind === 'DOT' ? (
                <DotBallEffect lite={activeEffect.mode === 'lite'} />
              ) : activeEffect.kind === 'RUN' ? (
                <RunBallEffect label={activeEffect.label} />
              ) : activeEffect.kind === 'FOUR' ? (
                <FourEffect lite={activeEffect.mode === 'lite'} />
              ) : activeEffect.kind === 'SIX' ? (
                <SixEffect lite={activeEffect.mode === 'lite'} />
              ) : activeEffect.kind === 'WICKET' ? (
                <WicketEffect lite={activeEffect.mode === 'lite'} />
              ) : activeEffect.kind === 'EXTRA' ? (
                <ExtraBadgeEffect label={activeEffect.label} />
              ) : activeEffect.kind === 'OVER_COMPLETE' ? (
                <OverCompleteEffect
                  label={activeEffect.label}
                  title={activeEffect.title}
                  chips={activeEffect.chips}
                />
              ) : activeEffect.kind === 'MATCH_RESULT' ? (
                <MatchResultEffect
                  title={activeEffect.title}
                  subtitle={activeEffect.subtitle}
                  matchKey={activeEffect.matchKey}
                  lite={activeEffect.mode === 'lite'}
                />
              ) : (
                <StaticOrToastBadge effect={activeEffect} />
              )}
            </Suspense>
          </div>
        </div>
      )}
    </>
  );
}

export default function EffectsStage(props) {
  return (
    <EffectsErrorBoundary>
      <StageInner {...props} />
    </EffectsErrorBoundary>
  );
}
