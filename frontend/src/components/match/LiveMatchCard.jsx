import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import TeamBadge from '../ui/TeamBadge';

export default function LiveMatchCard({ match, compact = false, linkTo }) {
  const isLive = match.status === 'LIVE';
  const isCompleted = match.status === 'COMPLETED';
  const href = linkTo || (isCompleted ? `/history?match=${match.slug || match.id}` : `/matches/${match.slug || match.id}`);

  return (
    <Link
      to={href}
      className={`group flex flex-col justify-between rounded-xl border bg-[#151E2B] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B6F23A]/50 hover:shadow-lg ${
        isLive ? 'border-[#FF4545]/40' : 'border-[#223044]'
      } ${compact ? 'p-4' : 'p-5'}`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-bold uppercase tracking-wider ${
              isLive
                ? 'bg-[#FF5263]/15 text-[#FF5263]'
                : isCompleted
                ? 'bg-[#35D0A0]/12 text-[#35D0A0]'
                : 'bg-[#1B2635] text-[#98A3B3]'
            }`}
          >
            {isLive && <span className="h-1.5 w-1.5 rounded-full bg-[#FF4545] animate-live-dot" />}
            {match.status}
          </span>
          <span className="font-semibold text-[#687386]">{match.matchType}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamBadge shortName={match.team1ShortName || match.team1Short} size="sm" />
            <span className="truncate text-sm font-bold text-[#F5F7FA]">
              {match.team1ShortName || match.team1Short}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#687386]">vs</span>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="truncate text-sm font-bold text-[#F5F7FA]">
              {match.team2ShortName || match.team2Short}
            </span>
            <TeamBadge shortName={match.team2ShortName || match.team2Short} size="sm" />
          </div>
        </div>

        <div className="text-xs font-medium text-[#98A3B3] truncate">{match.title}</div>

        {(match.innings1Score || match.innings2Score) && (
          <div className="space-y-1 rounded-lg bg-[#101722] px-3 py-2 font-mono-num text-xs text-[#F5F7FA]">
            {match.innings1Score && <div>{match.innings1Score}</div>}
            {match.innings2Score && <div className="text-[#98A3B3]">{match.innings2Score}</div>}
          </div>
        )}

        {match.resultSummary && (
          <p className="text-xs font-semibold text-[#35D0A0]">{match.resultSummary}</p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#1B2534] pt-3 text-[11px] text-[#687386]">
        <span className="inline-flex min-w-0 items-center gap-1 truncate">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{match.venue || 'TBD Venue'}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#B6F23A] group-hover:translate-x-0.5 transition">
          {isCompleted ? 'Review' : isLive ? 'Watch' : 'Preview'}
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}
