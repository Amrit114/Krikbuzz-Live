import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot, LineChart, Radio, ClipboardList } from 'lucide-react';
import { aiApi, matchApi } from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import FilterBar from '../components/ui/FilterBar';
import MatchHistoryTable from '../components/features/MatchHistoryTable';
import CommentaryFeed from '../components/match/CommentaryFeed';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';

export default function MatchHistoryPage() {
  const [params] = useSearchParams();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('');
  const [team, setTeam] = useState('');
  const [venue, setVenue] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedKey, setSelectedKey] = useState(params.get('match') || '');
  const [detail, setDetail] = useState(null);
  const [detailBalls, setDetailBalls] = useState([]);
  const [detailTab, setDetailTab] = useState('scorecard');
  const [detailLoading, setDetailLoading] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await aiApi.historyMatches();
      setHistory(list);
      if (!selectedKey && list.length > 0) {
        setSelectedKey(list[0].slug || String(list[0].id));
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load completed match archive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (!selectedKey) return;
    setDetailLoading(true);
    Promise.all([
      aiApi.matchReview(selectedKey).catch(() => null),
      matchApi.balls(selectedKey).catch(() => []),
    ])
      .then(([rev, balls]) => {
        setDetail(rev);
        setDetailBalls([...balls].reverse());
      })
      .finally(() => setDetailLoading(false));
  }, [selectedKey]);

  const teams = useMemo(() => {
    const set = new Set();
    history.forEach((m) => {
      if (m.team1Short) set.add(m.team1Short);
      if (m.team2Short) set.add(m.team2Short);
    });
    return [...set].sort().map((t) => ({ value: t, label: t }));
  }, [history]);

  const venues = useMemo(() => {
    const set = new Set();
    history.forEach((m) => {
      if (m.venue) set.add(m.venue);
    });
    return [...set].sort().map((v) => ({ value: v, label: v.split(',')[0] }));
  }, [history]);

  const formats = useMemo(() => {
    const set = new Set(history.map((m) => m.matchType).filter(Boolean));
    return [...set].sort().map((f) => ({ value: f, label: f }));
  }, [history]);

  const filtered = history.filter((m) => {
    if (format && m.matchType !== format) return false;
    if (team && m.team1Short !== team && m.team2Short !== team) return false;
    if (venue && m.venue !== venue) return false;
    if (dateFilter && m.playedAt && !m.playedAt.startsWith(dateFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.title?.toLowerCase().includes(q) ||
        m.venue?.toLowerCase().includes(q) ||
        m.topBatter?.toLowerCase().includes(q) ||
        m.bestBowler?.toLowerCase().includes(q) ||
        m.resultSummary?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const hasFilters = Boolean(search || format || team || venue || dateFilter);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Intelligence · Archive"
        title="Match History"
        description="Searchable archive of completed matches persisted in PostgreSQL, with full scorecards, innings summaries, and ball-by-ball records. Note: Tournament grouping is not yet modeled in the backend schema."
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search match, player, venue, or result…"
        hasActiveFilters={hasFilters}
        onClear={() => {
          setSearch('');
          setFormat('');
          setTeam('');
          setVenue('');
          setDateFilter('');
        }}
        filters={[
          { key: 'format', label: 'Format', value: format, onChange: setFormat, options: formats },
          { key: 'team', label: 'Team', value: team, onChange: setTeam, options: teams },
          { key: 'venue', label: 'Venue', value: venue, onChange: setVenue, options: venues },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-[#687386]">
        <label htmlFor="kb-history-date" className="font-medium">Filter by date:</label>
        <input
          id="kb-history-date"
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-[#223044] bg-[#151E2B] px-2.5 py-1.5 text-xs text-[#F5F7FA] focus:border-[#B6F23A] focus:outline-none"
        />
        <span>Showing {filtered.length} of {history.length} archived match(es)</span>
      </div>

      {error && <ErrorState message={error} onRetry={loadHistory} />}

      {loading ? (
        <LoadingState variant="table" rows={4} />
      ) : (
        <MatchHistoryTable matches={filtered} selectedKey={selectedKey} onSelect={setSelectedKey} />
      )}

      {/* Selected Match Scorecard & Ball-by-Ball Inspector */}
      {selectedKey && (
        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-5">
          {detailLoading || !detail ? (
            <LoadingState variant="table" rows={4} label="Loading scorecard…" />
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1B2534] pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#35D0A0]">
                    {detail.match.matchType} · {detail.match.venue} ·{' '}
                    <span className="text-[#FFB84D]">{detail.match.provenance || 'SEEDED_SYNTHETIC'}</span>
                  </span>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#F5F7FA]">
                    {detail.match.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#B6F23A]">
                    {detail.match.resultSummary}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/analytics?match=${selectedKey}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#101722] px-3 py-1.5 text-xs font-semibold text-[#F5F7FA] hover:border-[#35D0A0]/50"
                  >
                    <LineChart className="h-3.5 w-3.5 text-[#FFB84D]" /> Analytics
                  </Link>
                  <Link
                    to={`/ai-review?match=${selectedKey}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#B6F23A] px-3 py-1.5 text-xs font-bold text-[#080B12]"
                  >
                    <Bot className="h-3.5 w-3.5" /> Open in AI Analyst
                  </Link>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setDetailTab('scorecard')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    detailTab === 'scorecard' ? 'bg-[#B6F23A] text-[#080B12]' : 'bg-[#101722] text-[#98A3B3]'
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" /> Full Scorecard
                </button>
                <button
                  onClick={() => setDetailTab('balls')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    detailTab === 'balls' ? 'bg-[#B6F23A] text-[#080B12]' : 'bg-[#101722] text-[#98A3B3]'
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" /> Ball-by-Ball ({detailBalls.length})
                </button>
              </div>

              {detailTab === 'scorecard' ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  {(detail.scorecard?.innings || []).map((inn) => (
                    <div key={inn.inningsNumber} className="rounded-lg border border-[#223044] bg-[#101722] p-4 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-sm font-bold text-[#F5F7FA]">
                          Innings {inn.inningsNumber} — {inn.battingTeamName}
                        </h3>
                        <span className="font-mono-num text-sm font-extrabold text-[#B6F23A]">
                          {inn.totalRuns}/{inn.wickets} ({inn.overs})
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="border-b border-[#223044] text-[#687386]">
                            <tr>
                              <th className="py-1.5 text-left">Batter</th>
                              <th className="py-1.5 text-right">R</th>
                              <th className="py-1.5 text-right">B</th>
                              <th className="py-1.5 text-right">SR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1B2534] font-mono-num">
                            {inn.batting.map((b) => (
                              <tr key={b.playerId}>
                                <td className="py-1.5 pr-2 font-sans text-[#F5F7FA]">{b.playerName}</td>
                                <td className="py-1.5 text-right font-bold text-[#F5F7FA]">{b.runs}</td>
                                <td className="py-1.5 text-right text-[#98A3B3]">{b.balls}</td>
                                <td className="py-1.5 text-right text-[#687386]">{b.strikeRate}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <CommentaryFeed balls={detailBalls} maxHeight="440px" />
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
