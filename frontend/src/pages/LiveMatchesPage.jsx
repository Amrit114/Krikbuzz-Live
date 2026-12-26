import React, { useEffect, useState } from 'react';
import { Radio, RefreshCw } from 'lucide-react';
import { matchApi } from '../services/api';
import PageHeader from '../components/ui/PageHeader';
import LiveMatchCard from '../components/match/LiveMatchCard';
import FilterBar from '../components/ui/FilterBar';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';

export default function LiveMatchesPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await matchApi.list();
      setMatches(data);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load fixtures.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  const filtered = matches.filter((m) => {
    if (statusFilter && m.status !== statusFilter) return false;
    if (formatFilter && m.matchType !== formatFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.title?.toLowerCase().includes(q) ||
        m.venue?.toLowerCase().includes(q) ||
        m.team1Name?.toLowerCase().includes(q) ||
        m.team2Name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const liveList = filtered.filter((m) => m.status === 'LIVE');
  const otherList = filtered.filter((m) => m.status !== 'LIVE');

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Matchday Board"
        title="Live Matches & Fixtures"
        description="Real-time status board backed directly by Spring Boot match APIs. Select any match to open the broadcast Match Centre or historical review."
        actions={
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA] hover:border-[#B6F23A]/50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search teams, title, or venue…"
        hasActiveFilters={Boolean(search || statusFilter || formatFilter)}
        onClear={() => {
          setSearch('');
          setStatusFilter('');
          setFormatFilter('');
        }}
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'LIVE', label: 'Live' },
              { value: 'SCHEDULED', label: 'Upcoming' },
              { value: 'COMPLETED', label: 'Completed' },
            ],
          },
          {
            key: 'format',
            label: 'Format',
            value: formatFilter,
            onChange: setFormatFilter,
            options: [
              { value: 'T20', label: 'T20' },
              { value: 'ODI', label: 'ODI' },
              { value: 'TEST', label: 'TEST' },
            ],
          },
        ]}
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading ? (
        <LoadingState rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No matches found"
          description="No fixtures match your current search or filter criteria."
        />
      ) : (
        <div className="space-y-8">
          {liveList.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#FF5263]">
                <span className="h-2 w-2 rounded-full bg-[#FF5263] animate-live-dot" />
                Live Now ({liveList.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {liveList.map((m) => (
                  <LiveMatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}

          {otherList.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#98A3B3]">
                Upcoming &amp; Completed ({otherList.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {otherList.map((m) => (
                  <LiveMatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
