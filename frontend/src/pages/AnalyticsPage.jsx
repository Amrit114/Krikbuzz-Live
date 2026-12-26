import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, BarChart3, Flame, Scale, Trophy, Users } from 'lucide-react';
import { analyticsApi, matchApi } from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import StatisticsCard from '../components/ui/StatisticsCard';
import ChartCard from '../components/ui/ChartCard';
import TeamBadge from '../components/ui/TeamBadge';
import AiInlineChart from '../components/charts/AiInlineChart';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';

export default function AnalyticsPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState('match');

  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);

  const [selectedKey, setSelectedKey] = useState(params.get('match') || 'demo');
  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Team comparison state
  const [teamA, setTeamA] = useState('IND');
  const [teamB, setTeamB] = useState('AUS');
  const [teamComparison, setTeamComparison] = useState(null);
  const [teamError, setTeamError] = useState('');

  // Player comparison state
  const [playerA, setPlayerA] = useState('');
  const [playerB, setPlayerB] = useState('');
  const [playerComparison, setPlayerComparison] = useState([]);
  const [playerError, setPlayerError] = useState('');

  useEffect(() => {
    Promise.all([
      matchApi.list().catch(() => []),
      matchApi.teams().catch(() => []),
      analyticsApi.players().catch(() => []),
    ]).then(([m, t, p]) => {
      setMatches(m);
      setTeams(t);
      setPlayers(p);
      if (t.length >= 2) {
        setTeamA(t[0].shortName);
        setTeamB(t[1].shortName);
      }
      if (p.length >= 2) {
        setPlayerA(String(p[0].id));
        setPlayerB(String(p[1].id));
      }
    });
  }, []);

  const loadScorecard = async (key) => {
    setLoading(true);
    setError('');
    try {
      const sc = await matchApi.scorecard(key);
      setScorecard(sc);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load match analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScorecard(selectedKey);
  }, [selectedKey]);

  useEffect(() => {
    if (tab !== 'teams' || !teamA || !teamB) return;
    setTeamError('');
    analyticsApi
      .compareTeams(teamA, teamB)
      .then(setTeamComparison)
      .catch((err) => setTeamError(err.friendlyMessage || 'Could not compare teams.'));
  }, [tab, teamA, teamB]);

  useEffect(() => {
    if (tab !== 'players' || !playerA || !playerB) return;
    setPlayerError('');
    const ids = [...new Set([Number(playerA), Number(playerB)])];
    analyticsApi
      .comparePlayers(ids)
      .then(setPlayerComparison)
      .catch((err) => setPlayerError(err.friendlyMessage || 'Could not compare players.'));
  }, [tab, playerA, playerB]);

  const inningsList = scorecard?.innings || [];

  const wormChart = (() => {
    const byOver = new Map();
    const series = [];
    inningsList.forEach((inn) => {
      const label = `${inn.battingTeamShort} (Inn ${inn.inningsNumber})`;
      series.push(label);
      (inn.overSummaries || []).forEach((o) => {
        if (!byOver.has(o.overNumber)) byOver.set(o.overNumber, { label: `Ov ${o.overNumber}` });
        byOver.get(o.overNumber)[label] = o.cumulativeRuns;
      });
    });
    return {
      chartType: 'worm_area',
      title: 'Worm Chart — Cumulative Score Progression',
      series,
      data: [...byOver.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]),
    };
  })();

  const runRateChart = (() => {
    const byOver = new Map();
    const series = [];
    inningsList.forEach((inn) => {
      const label = `${inn.battingTeamShort} RR`;
      series.push(label);
      (inn.overSummaries || []).forEach((o) => {
        if (!byOver.has(o.overNumber)) byOver.set(o.overNumber, { label: `Ov ${o.overNumber}` });
        byOver.get(o.overNumber)[label] = o.runRate;
      });
    });
    return {
      chartType: 'run_rate_line',
      title: 'Run Rate Progression by Over',
      series,
      data: [...byOver.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]),
    };
  })();

  const runsPerOverChart = (() => {
    const byOver = new Map();
    const series = [];
    inningsList.forEach((inn) => {
      const label = `${inn.battingTeamShort} Runs`;
      series.push(label);
      (inn.overSummaries || []).forEach((o) => {
        if (!byOver.has(o.overNumber)) byOver.set(o.overNumber, { label: `Ov ${o.overNumber}` });
        byOver.get(o.overNumber)[label] = o.runs;
      });
    });
    return {
      chartType: 'over_comparison',
      title: 'Momentum — Runs per Over Comparison',
      series,
      data: [...byOver.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]),
    };
  })();

  const phaseChart = (() => {
    const byPhase = new Map();
    const series = [];
    inningsList.forEach((inn) => {
      const label = `${inn.battingTeamShort} RR`;
      series.push(label);
      (inn.phaseBreakdown || []).forEach((p) => {
        if (!byPhase.has(p.phase)) byPhase.set(p.phase, { label: `${p.phase} (${p.overRange})` });
        byPhase.get(p.phase)[label] = p.runRate;
      });
    });
    return {
      chartType: 'phase_comparison',
      title: 'Phase Run-Rate Comparison',
      series,
      data: [...byPhase.values()],
    };
  })();

  const allBatters = inningsList
    .flatMap((i) => i.batting.map((b) => ({ ...b, team: i.battingTeamShort })))
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 8);

  const allBowlers = inningsList
    .flatMap((i) => i.bowling.map((b) => ({ ...b, team: i.bowlingTeamShort })))
    .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy)
    .slice(0, 8);

  const allWickets = inningsList.flatMap((i) =>
    (i.fallOfWickets || []).map((f) => ({ ...f, team: i.battingTeamShort, inn: i.inningsNumber }))
  );

  const peakOver = inningsList
    .flatMap((i) => i.overSummaries.map((o) => ({ ...o, team: i.battingTeamShort })))
    .sort((a, b) => b.runs - a.runs)[0];

  const totalWickets = inningsList.reduce((s, i) => s + i.wickets, 0);
  const totalRuns = inningsList.reduce((s, i) => s + i.totalRuns, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Intelligence · Real Match Telemetry"
        title="Analytics & Comparisons"
        description="Calculated deterministically from stored PostgreSQL ball_events and match_innings — zero invented statistics."
        actions={
          tab === 'match' && (
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              aria-label="Select match for analytics"
              className="rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA] focus:border-[#B6F23A] focus:outline-none"
            >
              <option value="demo">IND vs AUS — Live Demo</option>
              {matches
                .filter((m) => m.slug !== 'demo')
                .map((m) => (
                  <option key={m.id} value={m.slug || String(m.id)}>
                    {m.title} ({m.status})
                  </option>
                ))}
            </select>
          )
        }
      />

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'match', label: 'Match Charts', icon: BarChart3 },
          { id: 'teams', label: 'Team Comparison', icon: Scale },
          { id: 'players', label: 'Player Comparison', icon: Users },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-[#B6F23A] text-[#080B12]'
                : 'border border-[#223044] bg-[#151E2B] text-[#98A3B3] hover:text-[#F5F7FA]'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* MATCH CHARTS TAB */}
      {tab === 'match' && (
        <>
          {error && <ErrorState message={error} onRetry={() => loadScorecard(selectedKey)} />}
          {loading || !scorecard ? (
            <LoadingState rows={3} />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatisticsCard label="Total Runs" value={totalRuns} subtext={scorecard.matchType} icon={Activity} accent="lime" />
                <StatisticsCard label="Total Wickets" value={totalWickets} subtext="Across innings" icon={Flame} accent="wicket" />
                <StatisticsCard
                  label="Highest Over"
                  value={peakOver ? `${peakOver.runs} runs` : '—'}
                  subtext={peakOver ? `${peakOver.team} · Over ${peakOver.overNumber}` : 'No overs yet'}
                  icon={BarChart3}
                  accent="gold"
                />
                <StatisticsCard
                  label="Top Batter"
                  value={allBatters[0] ? `${allBatters[0].runs} (${allBatters[0].balls})` : '—'}
                  subtext={allBatters[0]?.playerName || 'No batting data'}
                  icon={Trophy}
                  accent="mint"
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <AiInlineChart chart={wormChart} height={250} />
                <AiInlineChart chart={runRateChart} height={250} />
                <AiInlineChart chart={runsPerOverChart} height={250} />
                <AiInlineChart chart={phaseChart} height={250} />
              </div>

              <ChartCard title="Wicket Timeline" subtitle="Exact fall-of-wicket markers" badge="Fall of Wickets">
                {allWickets.length === 0 ? (
                  <p className="text-xs text-[#687386]">No wickets have fallen yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {allWickets.map((w, i) => (
                      <div key={`${w.inn}-${w.wicketNumber}-${i}`} className="rounded-lg border border-[#FF5263]/35 bg-[#FF5263]/8 px-3 py-2 text-xs">
                        <div className="flex items-center gap-2 font-mono-num">
                          <span className="font-bold text-[#FF5263]">{w.team} {w.score}/{w.wicketNumber}</span>
                          <span className="text-[#687386]">({w.overs} ov)</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#F5F7FA]">
                          {w.batterName} <span className="text-[#98A3B3]">· {w.wicketType}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ChartCard>

              <div className="grid gap-5 lg:grid-cols-2">
                <ChartCard title="Batting Impact Comparison" badge="Top 8">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-[#223044] text-[#687386]">
                        <tr>
                          <th className="py-2 text-left">Batter</th>
                          <th className="py-2 text-right">R</th>
                          <th className="py-2 text-right">B</th>
                          <th className="py-2 text-right">4s/6s</th>
                          <th className="py-2 text-right">SR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2534] font-mono-num">
                        {allBatters.map((b) => (
                          <tr key={`${b.team}-${b.playerId}`}>
                            <td className="py-2 pr-2 font-sans">
                              <span className="font-semibold text-[#F5F7FA]">{b.playerName}</span>
                              <span className="ml-1.5 text-[10px] text-[#687386]">{b.team}</span>
                            </td>
                            <td className="py-2 text-right font-bold text-[#B6F23A]">{b.runs}</td>
                            <td className="py-2 text-right text-[#98A3B3]">{b.balls}</td>
                            <td className="py-2 text-right text-[#98A3B3]">{b.fours}/{b.sixes}</td>
                            <td className="py-2 text-right text-[#F5F7FA]">{b.strikeRate}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ChartCard>

                <ChartCard title="Bowling Spell Comparison" badge="Top 8">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="border-b border-[#223044] text-[#687386]">
                        <tr>
                          <th className="py-2 text-left">Bowler</th>
                          <th className="py-2 text-right">O</th>
                          <th className="py-2 text-right">R</th>
                          <th className="py-2 text-right">W</th>
                          <th className="py-2 text-right">Econ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2534] font-mono-num">
                        {allBowlers.map((bw) => (
                          <tr key={`${bw.team}-${bw.playerId}`}>
                            <td className="py-2 pr-2 font-sans">
                              <span className="font-semibold text-[#F5F7FA]">{bw.playerName}</span>
                              <span className="ml-1.5 text-[10px] text-[#687386]">{bw.team}</span>
                            </td>
                            <td className="py-2 text-right text-[#98A3B3]">{bw.overs}</td>
                            <td className="py-2 text-right text-[#98A3B3]">{bw.runsConceded}</td>
                            <td className="py-2 text-right font-bold text-[#FF5263]">{bw.wickets}</td>
                            <td className="py-2 text-right text-[#35D0A0]">{bw.economy}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ChartCard>
              </div>
            </>
          )}
        </>
      )}

      {/* TEAM COMPARISON TAB */}
      {tab === 'teams' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#223044] bg-[#151E2B] p-4">
            <select
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.shortName}>{t.name} ({t.shortName})</option>
              ))}
            </select>
            <span className="text-xs font-bold text-[#687386]">vs</span>
            <select
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.shortName}>{t.name} ({t.shortName})</option>
              ))}
            </select>
          </div>

          {teamError && <ErrorState message={teamError} />}

          {teamComparison && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#687386]">
                  Stored Head-to-Head Record ({teamComparison.headToHeadMatches} completed matches)
                </div>
                <div className="mt-3 flex items-center justify-center gap-6">
                  <div className="flex items-center gap-2.5">
                    <TeamBadge shortName={teamComparison.team1.shortName} size="lg" />
                    <span className="font-mono-num text-3xl font-extrabold text-[#B6F23A]">
                      {teamComparison.team1H2hWins}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-[#687386]">–</span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num text-3xl font-extrabold text-[#35D0A0]">
                      {teamComparison.team2H2hWins}
                    </span>
                    <TeamBadge shortName={teamComparison.team2.shortName} size="lg" />
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-[#687386]">{teamComparison.dataNote}</p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {[teamComparison.team1, teamComparison.team2].map((t) => (
                  <ChartCard key={t.shortName} title={t.teamName} badge={t.shortName}>
                    <div className="grid grid-cols-2 gap-3 font-mono-num text-xs">
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Played / W-L</div>
                        <div className="mt-1 text-base font-bold text-[#F5F7FA]">
                          {t.matchesPlayed} · {t.wins}-{t.losses}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Win Rate</div>
                        <div className="mt-1 text-base font-bold text-[#B6F23A]">{t.winPct}%</div>
                      </div>
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Avg Score</div>
                        <div className="mt-1 text-base font-bold text-[#35D0A0]">{t.avgScore}</div>
                      </div>
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Highest Total</div>
                        <div className="mt-1 text-base font-bold text-[#F5C451]">{t.highestTotal}</div>
                      </div>
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Avg Wickets Lost</div>
                        <div className="mt-1 text-base font-bold text-[#F5F7FA]">{t.avgWicketsLost}</div>
                      </div>
                      <div className="rounded-lg bg-[#101722] p-3">
                        <div className="text-[10px] uppercase text-[#687386]">Recent Form</div>
                        <div className="mt-1 flex gap-1">
                          {t.recentForm.length === 0 ? '—' : t.recentForm.map((r, i) => (
                            <span
                              key={i}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                r === 'W' ? 'bg-[#35D0A0]/20 text-[#35D0A0]' : 'bg-[#FF5263]/20 text-[#FF5263]'
                              }`}
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </ChartCard>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PLAYER COMPARISON TAB */}
      {tab === 'players' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#223044] bg-[#151E2B] p-4">
            <select
              value={playerA}
              onChange={(e) => setPlayerA(e.target.value)}
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
            >
              {players.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.fullName} ({p.teamShortName || p.teamName})</option>
              ))}
            </select>
            <span className="text-xs font-bold text-[#687386]">vs</span>
            <select
              value={playerB}
              onChange={(e) => setPlayerB(e.target.value)}
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
            >
              {players.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.fullName} ({p.teamShortName || p.teamName})</option>
              ))}
            </select>
          </div>

          {playerError && <ErrorState message={playerError} />}

          {playerComparison.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-[#223044] bg-[#151E2B]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#223044] bg-[#101722] text-[10px] font-semibold uppercase tracking-wider text-[#687386]">
                    <tr>
                      <th className="px-4 py-3">Player</th>
                      <th className="px-4 py-3 text-right">Mat</th>
                      <th className="px-4 py-3 text-right">Runs</th>
                      <th className="px-4 py-3 text-right">Avg</th>
                      <th className="px-4 py-3 text-right">SR</th>
                      <th className="px-4 py-3 text-right">HS</th>
                      <th className="px-4 py-3 text-right">50/100</th>
                      <th className="px-4 py-3 text-right">4s/6s</th>
                      <th className="px-4 py-3 text-right">Wkts</th>
                      <th className="px-4 py-3 text-right">Econ</th>
                      <th className="px-4 py-3 text-right">Bowl Avg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2534] font-mono-num">
                    {playerComparison.map((p) => (
                      <tr key={p.playerId}>
                        <td className="px-4 py-3 font-sans">
                          <div className="font-bold text-[#F5F7FA]">{p.fullName}</div>
                          <div className="text-[10px] text-[#687386]">{p.teamShort} · {p.role}</div>
                        </td>
                        <td className="px-4 py-3 text-right text-[#98A3B3]">{p.matches}</td>
                        <td className="px-4 py-3 text-right font-bold text-[#B6F23A]">{p.runs}</td>
                        <td className="px-4 py-3 text-right text-[#F5F7FA]">{p.battingAverage ?? '—'}</td>
                        <td className="px-4 py-3 text-right text-[#35D0A0]">{p.strikeRate}</td>
                        <td className="px-4 py-3 text-right text-[#F5C451]">{p.highestScore}</td>
                        <td className="px-4 py-3 text-right text-[#98A3B3]">{p.fifties}/{p.hundreds}</td>
                        <td className="px-4 py-3 text-right text-[#98A3B3]">{p.fours}/{p.sixes}</td>
                        <td className="px-4 py-3 text-right font-bold text-[#FF5263]">{p.wickets}</td>
                        <td className="px-4 py-3 text-right text-[#35D0A0]">{p.economy}</td>
                        <td className="px-4 py-3 text-right text-[#98A3B3]">{p.bowlingAverage ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
