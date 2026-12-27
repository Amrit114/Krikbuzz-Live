import React from 'react';
import { WifiOff } from 'lucide-react';
import TeamBadge from '../ui/TeamBadge';
import PlayerCard from '../ui/PlayerCard';
import RecentBalls from '../ui/RecentBalls';
import { RollingNumber } from '../animations/CricketAnimations';
import { usePreferencesStore } from '../../store/preferencesStore';

export default function Scoreboard({
  scorecard,
  wsStatus,
  offlineMode = false,
  lastSyncedAt = null,
  scoreboardEvent = null,
  actions,
}) {
  const { celebrationsEnabled, motionEnabled } = usePreferencesStore();
  if (!scorecard) return null;

  const currentInn = scorecard.innings?.[scorecard.innings.length - 1];
  const isLive = scorecard.status === 'LIVE';

  const strikerEntry = currentInn?.batting?.find((b) => b.playerName === scorecard.strikerName);
  const nonStrikerEntry = currentInn?.batting?.find((b) => b.playerName === scorecard.nonStrikerName);
  const bowlerEntry = currentInn?.bowling?.find((b) => b.playerName === scorecard.bowlerName);

  let partnershipText = null;
  if (currentInn) {
    const lastFow = currentInn.fallOfWickets?.[currentInn.fallOfWickets.length - 1];
    const pRuns = currentInn.totalRuns - (lastFow ? lastFow.score : 0);
    partnershipText = `${pRuns} run${pRuns === 1 ? '' : 's'} (since ${lastFow ? `wicket ${lastFow.wicketNumber}` : 'start'})`;
  }

  const showEffects = Boolean(scoreboardEvent && celebrationsEnabled && motionEnabled);
  const evKind = showEffects ? scoreboardEvent.kind : null;
  const isFour = evKind === 'FOUR';
  const isSix = evKind === 'SIX';
  const isWicket = evKind === 'WICKET';
  const isExtra = evKind === 'WD' || evKind === 'NB' || evKind === 'BYE' || evKind === 'LB' || evKind === 'EXTRA';

  const hasWinProb =
    scorecard.estimatedWinProbTeam1 != null &&
    scorecard.estimatedWinProbTeam2 != null &&
    Number.isFinite(Number(scorecard.estimatedWinProbTeam1)) &&
    Number.isFinite(Number(scorecard.estimatedWinProbTeam2));

  return (
    <section
      aria-label="Live broadcast scoreboard"
      className={`relative rounded-xl border bg-[#151E2B] overflow-hidden transition-colors duration-300 ${
        isWicket
          ? 'border-[#FF4545]/75'
          : isSix
          ? 'border-[#F6C453]/75'
          : isFour
          ? 'border-[#25C58B]/70'
          : 'border-[#223044]'
      }`}
    >
      {/* Event-driven overlay effects (never delay score updates) */}
      {isFour && (
        <div
          key={`four-${scoreboardEvent.id}`}
          aria-hidden="true"
          className="animate-four-sweep pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 bg-gradient-to-r from-transparent via-[#25C58B]/28 to-transparent"
        />
      )}
      {isSix && (
        <div key={`six-${scoreboardEvent.id}`} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="animate-six-glow absolute inset-0 bg-gradient-to-tr from-[#F6C453]/18 via-transparent to-[#F6C453]/22" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 640 200" preserveAspectRatio="none">
            <path d="M 40 160 Q 320 -25 600 115" stroke="#F6C453" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 6" fill="none" />
          </svg>
          <span
            className="animate-six-ball-arc absolute left-0 top-0 h-3.5 w-3.5 rounded-full bg-[#F6C453] shadow-[0_0_12px_#F6C453]"
          />
        </div>
      )}
      {isWicket && (
        <div
          key={`wflash-${scoreboardEvent.id}`}
          aria-hidden="true"
          className="animate-wicket-flash pointer-events-none absolute inset-0 z-20 bg-[#FF4545]"
        />
      )}

      {/* Top Broadcast Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#1B2534] bg-[#101722] px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isLive ? 'bg-[#FF4545]/18 text-[#FF5E5E]' : 'bg-[#1B2635] text-[#98A3B3]'
            }`}
          >
            {isLive && <span className="h-1.5 w-1.5 rounded-full bg-[#FF4545] animate-live-dot" />}
            {scorecard.status}
          </span>
          <span className="text-xs font-semibold text-[#F5F7FA]">{scorecard.title}</span>
          <span className="hidden text-xs text-[#687386] sm:inline">· {scorecard.venue}</span>

          {showEffects && (isFour || isSix || isWicket || isExtra) && (
            <span
              key={`pill-${scoreboardEvent.id}`}
              className={`animate-delivery-enter rounded px-2 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wider ${
                isWicket
                  ? 'bg-[#FF4545] text-white'
                  : isSix
                  ? 'bg-[#F6C453] text-[#080D18]'
                  : isFour
                  ? 'bg-[#25C58B] text-[#080D18]'
                  : 'bg-[#FFB84D] text-[#080D18]'
              }`}
            >
              {isExtra ? evKind : `${evKind}!`}
            </span>
          )}

          {offlineMode && (
            <span className="inline-flex items-center gap-1 rounded bg-[#FFB84D]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFB84D]">
              <WifiOff className="h-3 w-3" />
              Cached{lastSyncedAt ? ` (${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : ''} · Not live
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {wsStatus && (
            <span className="font-mono-num text-[11px] text-[#687386]">
              Stream:{' '}
              <span className={wsStatus === 'live' ? 'font-semibold text-[#35D0A0]' : 'text-[#FFB84D]'}>
                {wsStatus}
              </span>{' '}
              · #{scorecard.latestSequenceNo ?? 0}
            </span>
          )}
          {actions}
        </div>
      </div>

      {/* Main Score Band */}
      {currentInn && (
        <div
          className={`relative z-10 grid gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:items-center ${
            isWicket ? 'animate-wicket-shake' : ''
          }`}
        >
          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center gap-3">
              <TeamBadge shortName={currentInn.battingTeamShort} size="xl" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#98A3B3]">
                  <span className="text-[#F5F7FA]">{currentInn.battingTeamName}</span>
                  <span>vs</span>
                  <span>{currentInn.bowlingTeamShort}</span>
                  <span className="rounded bg-[#1B2635] px-1.5 py-0.5 text-[10px] text-[#98A3B3]">
                    Inn {currentInn.inningsNumber}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-3">
                  <span className="inline-flex items-baseline font-mono-num text-4xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-5xl">
                    <RollingNumber value={currentInn.totalRuns} />
                    <span className="text-[#687386]">/</span>
                    <RollingNumber
                      value={currentInn.wickets}
                      className={isWicket ? 'text-[#FF4545]' : ''}
                    />
                  </span>
                  <span className="font-mono-num text-lg font-semibold text-[#98A3B3]">
                    {currentInn.overs} ov
                  </span>
                </div>
              </div>
            </div>

            {/* Key Rate Metrics Strip */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono-num text-xs">
              <div className="rounded-lg bg-[#101722] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[#687386]">CRR</div>
                <div className="mt-0.5 font-bold text-[#B6F23A]">{currentInn.runRate}</div>
              </div>
              <div className="rounded-lg bg-[#101722] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[#687386]">Extras</div>
                <div className="mt-0.5 font-bold text-[#F5F7FA]">{currentInn.extras?.total ?? 0}</div>
              </div>
              <div className="rounded-lg bg-[#101722] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[#687386]">
                  {currentInn.targetRuns ? 'Target' : 'Format'}
                </div>
                <div className="mt-0.5 font-bold text-[#FFB84D]">
                  {currentInn.targetRuns || scorecard.matchType}
                </div>
              </div>
              <div className="rounded-lg bg-[#101722] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[#687386]">
                  {currentInn.targetRuns ? 'RRR' : 'Partnership'}
                </div>
                <div className="mt-0.5 truncate font-bold text-[#35D0A0]">
                  {currentInn.targetRuns
                    ? currentInn.requiredRunRate
                    : `${currentInn.totalRuns - (currentInn.fallOfWickets?.[currentInn.fallOfWickets.length - 1]?.score || 0)}*`}
                </div>
              </div>
            </div>

            {currentInn.targetRuns && (
              <div className="rounded-lg border border-[#FFB84D]/30 bg-[#FFB84D]/10 px-3 py-2 text-xs font-medium text-[#FFB84D] font-mono-num">
                {currentInn.battingTeamName} needs <strong>{currentInn.runsNeeded}</strong> runs from{' '}
                <strong>{currentInn.ballsRemaining}</strong> legal balls (RRR {currentInn.requiredRunRate}).
              </div>
            )}
            {!currentInn.targetRuns && partnershipText && (
              <div className="text-xs text-[#98A3B3]">
                Current partnership: <span className="font-mono-num font-semibold text-[#F5F7FA]">{partnershipText}</span>
              </div>
            )}
            {scorecard.resultSummary && (
              <div className="rounded-lg border border-[#35D0A0]/35 bg-[#35D0A0]/10 px-3 py-2 text-xs font-semibold text-[#35D0A0]">
                {scorecard.resultSummary}
              </div>
            )}
          </div>

          {/* Crease Players & Recent Balls */}
          <div className="space-y-4 lg:col-span-6">
            <div className="grid gap-2 sm:grid-cols-3">
              <PlayerCard
                role="Batter"
                name={scorecard.strikerName}
                statLine={strikerEntry ? `${strikerEntry.runs} (${strikerEntry.balls}) · SR ${strikerEntry.strikeRate}` : null}
                active
                accent="lime"
              />
              <PlayerCard
                role="Non-Striker"
                name={scorecard.nonStrikerName}
                statLine={nonStrikerEntry ? `${nonStrikerEntry.runs} (${nonStrikerEntry.balls})` : null}
              />
              <PlayerCard
                role="Bowler"
                name={scorecard.bowlerName}
                statLine={bowlerEntry ? `${bowlerEntry.wickets}/${bowlerEntry.runsConceded} (${bowlerEntry.overs})` : null}
                accent="mint"
              />
            </div>

            <div className="rounded-lg border border-[#223044] bg-[#101722] p-3">
              <RecentBalls
                deliveries={currentInn.recentDeliveries || []}
                limit={12}
                latestSeq={scoreboardEvent?.id ?? null}
              />
            </div>
          </div>
        </div>
      )}

      {/* Win Probability Strip */}
      <div className="relative z-10 border-t border-[#1B2534] bg-[#101722] px-4 py-3 sm:px-6">
        {hasWinProb ? (
          <>
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#F5F7FA]">
                {scorecard.team1Short}{' '}
                <span className="font-mono-num text-[#B6F23A]">{scorecard.estimatedWinProbTeam1}%</span>
              </span>
              <span className="hidden text-[10px] uppercase tracking-wider text-[#687386] sm:inline">
                Estimated Win Probability (model-derived)
              </span>
              <span className="font-semibold text-[#F5F7FA]">
                <span className="font-mono-num text-[#35D0A0]">{scorecard.estimatedWinProbTeam2}%</span>{' '}
                {scorecard.team2Short}
              </span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-[#1B2635]">
              <div
                className="bg-[#B6F23A] transition-[width] duration-700 ease-out"
                style={{ width: `${scorecard.estimatedWinProbTeam1}%` }}
              />
              <div
                className="bg-[#35D0A0] transition-[width] duration-700 ease-out"
                style={{ width: `${scorecard.estimatedWinProbTeam2}%` }}
              />
            </div>
          </>
        ) : (
          <div className="text-center text-[11px] text-[#687386]">
            Win probability will appear once sufficient delivery data is available.
          </div>
        )}
      </div>
    </section>
  );
}
