import React from 'react';
import { WifiOff } from 'lucide-react';
import TeamBadge from '../ui/TeamBadge';
import PlayerCard from '../ui/PlayerCard';
import RecentBalls from '../ui/RecentBalls';

export default function Scoreboard({ scorecard, wsStatus, offlineMode = false, lastSyncedAt = null, actions }) {
  if (!scorecard) return null;
  const currentInn = scorecard.innings?.[scorecard.innings.length - 1];
  const isLive = scorecard.status === 'LIVE';

  const strikerEntry = currentInn?.batting?.find((b) => b.playerName === scorecard.strikerName);
  const nonStrikerEntry = currentInn?.batting?.find((b) => b.playerName === scorecard.nonStrikerName);
  const bowlerEntry = currentInn?.bowling?.find((b) => b.playerName === scorecard.bowlerName);

  // Partnership runs computed directly from fall-of-wickets vs total score (zero fabrication)
  let partnershipText = null;
  if (currentInn) {
    const lastFow = currentInn.fallOfWickets?.[currentInn.fallOfWickets.length - 1];
    const pRuns = currentInn.totalRuns - (lastFow ? lastFow.score : 0);
    partnershipText = `${pRuns} run${pRuns === 1 ? '' : 's'} (since ${lastFow ? `wicket ${lastFow.wicketNumber}` : 'start'})`;
  }

  return (
    <section
      aria-label="Live broadcast scoreboard"
      className="rounded-xl border border-[#223044] bg-[#151E2B] overflow-hidden"
    >
      {/* Top Broadcast Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1B2534] bg-[#101722] px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isLive ? 'bg-[#FF5263]/15 text-[#FF5263]' : 'bg-[#1B2635] text-[#98A3B3]'
            }`}
          >
            {isLive && <span className="h-1.5 w-1.5 rounded-full bg-[#FF5263] animate-live-dot" />}
            {scorecard.status}
          </span>
          <span className="text-xs font-semibold text-[#F5F7FA]">{scorecard.title}</span>
          <span className="hidden text-xs text-[#687386] sm:inline">· {scorecard.venue}</span>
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
        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:items-center">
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
                  <span
                    key={`${currentInn.totalRuns}-${currentInn.wickets}`}
                    className="animate-score-tick font-mono-num text-4xl font-extrabold tracking-tight text-[#F5F7FA] sm:text-5xl"
                  >
                    {currentInn.totalRuns}/{currentInn.wickets}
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
              <RecentBalls deliveries={currentInn.recentDeliveries || []} limit={12} />
            </div>
          </div>
        </div>
      )}

      {/* Win Probability Strip */}
      <div className="border-t border-[#1B2534] bg-[#101722] px-4 py-3 sm:px-6">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#F5F7FA]">
            {scorecard.team1Short} <span className="font-mono-num text-[#B6F23A]">{scorecard.estimatedWinProbTeam1}%</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#687386]">
            Estimated Win Probability (not guaranteed)
          </span>
          <span className="font-semibold text-[#F5F7FA]">
            <span className="font-mono-num text-[#35D0A0]">{scorecard.estimatedWinProbTeam2}%</span> {scorecard.team2Short}
          </span>
        </div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-[#1B2635]">
          <div
            className="bg-[#B6F23A] transition-all duration-500"
            style={{ width: `${scorecard.estimatedWinProbTeam1}%` }}
          />
          <div
            className="bg-[#35D0A0] transition-all duration-500"
            style={{ width: `${scorecard.estimatedWinProbTeam2}%` }}
          />
        </div>
      </div>
    </section>
  );
}
