import React, { useEffect, useState } from 'react';
import {
  Activity,
  ClipboardCheck,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { adminApi, matchApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import PageHeader from '../components/ui/PageHeader';
import StatisticsCard from '../components/ui/StatisticsCard';
import ConfirmationDialog from '../components/ui/ConfirmationDialog';
import ErrorState from '../components/ui/ErrorState';

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [confirmPauseOpen, setConfirmPauseOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Verified history import form
  const [impTitle, setImpTitle] = useState('');
  const [impTeam1, setImpTeam1] = useState('IND');
  const [impTeam2, setImpTeam2] = useState('AUS');
  const [impWinner, setImpWinner] = useState('IND');
  const [impResult, setImpResult] = useState('');
  const [impVenue, setImpVenue] = useState('');
  const [matchSearch, setMatchSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const loadAll = async () => {
    try {
      const [d, u, m, logs] = await Promise.all([
        adminApi.dashboard(),
        adminApi.users(),
        matchApi.list(),
        adminApi.auditLogs(),
      ]);
      setDashboard(d);
      setUsers(u);
      setMatches(m);
      setAuditLogs(logs);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'ADMIN role required.');
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAll();
      const id = setInterval(loadAll, 5000);
      return () => clearInterval(id);
    }
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-3">
        <Shield className="mx-auto h-10 w-10 text-[#FF5263]" />
        <h1 className="font-display text-xl font-bold text-[#F5F7FA]">Restricted Admin Console</h1>
        <p className="text-sm text-[#98A3B3]">
          Access to this page and its backing endpoints requires the{' '}
          <strong className="text-[#F5C451]">ADMIN</strong> role enforced by Spring Security.
        </p>
      </div>
    );
  }

  const runSimAction = async (action) => {
    setActionMsg('');
    try {
      const res =
        action === 'start'
          ? await adminApi.startSim('demo')
          : action === 'pause'
          ? await adminApi.stopSim('demo')
          : await adminApi.resetSim('demo');
      setActionMsg(res.message);
      await loadAll();
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setActionMsg('');
    try {
      const res = await adminApi.importHistoryMatch({
        title: impTitle.trim(),
        matchType: 'T20',
        team1Short: impTeam1,
        team2Short: impTeam2,
        winnerShort: impWinner || null,
        resultSummary: impResult.trim(),
        venue: impVenue.trim() || null,
      });
      setActionMsg(`Imported verified match: ${res.title}`);
      setImpTitle('');
      setImpResult('');
      setImpVenue('');
      await loadAll();
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const sim = dashboard?.simulator;
  const filteredMatches = matches.filter((m) =>
    !matchSearch.trim() ||
    m.title?.toLowerCase().includes(matchSearch.toLowerCase()) ||
    m.slug?.toLowerCase().includes(matchSearch.toLowerCase())
  );
  const filteredUsers = users.filter((u) =>
    !userSearch.trim() ||
    u.displayName?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Administration · RBAC Protected"
        title="Admin Operations Dashboard"
        description="Control the demo simulator, import verified historical matches, review audit logs, and monitor live WebSocket and AI telemetry."
        actions={
          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs font-semibold text-[#F5F7FA]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
      />

      {error && <ErrorState message={error} onRetry={loadAll} />}
      {actionMsg && (
        <div className="rounded-lg border border-[#35D0A0]/40 bg-[#35D0A0]/10 px-4 py-2.5 text-xs font-semibold text-[#35D0A0]">
          {actionMsg}
        </div>
      )}

      {/* Simulator Coordinator Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#223044] bg-[#151E2B] p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Radio className={`h-4 w-4 ${sim?.running ? 'text-[#35D0A0] animate-live-dot' : 'text-[#687386]'}`} />
            <h2 className="font-display text-base font-bold text-[#F5F7FA]">
              Demo Simulator ({sim?.demoSlug || 'demo'})
            </h2>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                sim?.running ? 'bg-[#35D0A0]/15 text-[#35D0A0]' : 'bg-[#FFB84D]/15 text-[#FFB84D]'
              }`}
            >
              {sim?.running ? 'Running' : 'Paused'}
            </span>
          </div>
          <p className="font-mono-num text-xs text-[#98A3B3]">
            Interval: {sim?.intervalMs}ms · Balls this uptime: {sim?.totalSimulatedBalls} · Last: {sim?.lastOutcome}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runSimAction('start')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B6F23A] px-3.5 py-2 text-xs font-bold text-[#080B12] hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" /> Start / Resume
          </button>
          <button
            onClick={() => setConfirmPauseOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB84D]/45 bg-[#FFB84D]/10 px-3.5 py-2 text-xs font-bold text-[#FFB84D]"
          >
            <Pause className="h-3.5 w-3.5" /> Pause
          </button>
          <button
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF5263]/45 bg-[#FF5263]/10 px-3.5 py-2 text-xs font-bold text-[#FF5263]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
          </button>
        </div>
      </section>

      {dashboard && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatisticsCard label="Active WS Clients" value={dashboard.activeWebSocketClients} icon={Activity} accent="mint" />
          <StatisticsCard label="Balls Stored" value={dashboard.totalBalls} icon={Radio} accent="lime" />
          <StatisticsCard label="Registered Users" value={dashboard.totalUsers} icon={Users} />
          <StatisticsCard label="AI Commentary" value={dashboard.commentaryGenerated} icon={Sparkles} accent="gold" />
          <StatisticsCard label="Predictions" value={dashboard.totalPredictions} icon={Activity} />
          <StatisticsCard label="Review Chats" value={dashboard.aiReviewConversations} icon={Sparkles} />
          <StatisticsCard label="Viewpoints" value={dashboard.viewpointPredictions} icon={Activity} />
          <StatisticsCard label="Moderation Blocks" value={dashboard.rejectedChatAttempts} icon={Shield} accent="wicket" />
        </div>
      )}

      {/* Historical Data Import + Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
            <Upload className="h-4 w-4 text-[#35D0A0]" /> Import Verified Historical Match
          </h2>
          <form onSubmit={handleImport} className="grid gap-3 text-xs sm:grid-cols-2">
            <input
              required
              value={impTitle}
              onChange={(e) => setImpTitle(e.target.value)}
              placeholder="Match title (e.g. IND vs AUS 2nd T20I)"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA] sm:col-span-2"
            />
            <input
              value={impTeam1}
              onChange={(e) => setImpTeam1(e.target.value.toUpperCase())}
              placeholder="Team 1 (IND)"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA]"
            />
            <input
              value={impTeam2}
              onChange={(e) => setImpTeam2(e.target.value.toUpperCase())}
              placeholder="Team 2 (AUS)"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA]"
            />
            <input
              value={impWinner}
              onChange={(e) => setImpWinner(e.target.value.toUpperCase())}
              placeholder="Winner code (IND)"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA]"
            />
            <input
              value={impVenue}
              onChange={(e) => setImpVenue(e.target.value)}
              placeholder="Venue"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA]"
            />
            <input
              required
              value={impResult}
              onChange={(e) => setImpResult(e.target.value)}
              placeholder="Result summary (e.g. India won by 4 wickets)"
              className="rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA] sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#35D0A0] py-2 font-bold text-[#080B12] hover:opacity-90 sm:col-span-2"
            >
              Import as VERIFIED_IMPORT
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#F5F7FA]">
            <ClipboardCheck className="h-4 w-4 text-[#F5C451]" /> Audit Logs ({auditLogs.length})
          </h2>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#687386]">No administrative events recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="rounded-lg bg-[#101722] px-3 py-2 text-xs">
                  <div className="flex justify-between font-mono-num">
                    <span className="font-bold text-[#B6F23A]">{log.action}</span>
                    <span className="text-[10px] text-[#687386]">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#98A3B3]">
                    {log.actorEmail} → {log.targetType}:{log.targetId} {log.details ? `· ${log.details}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#F5F7FA]">Matches ({filteredMatches.length})</h2>
            <input
              value={matchSearch}
              onChange={(e) => setMatchSearch(e.target.value)}
              placeholder="Filter matches…"
              aria-label="Filter matches"
              className="w-36 rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-1 text-[11px] text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
            />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {filteredMatches.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#687386]">No matching fixtures.</p>
            ) : (
            filteredMatches.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-[#101722] px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#F5F7FA]">{m.title}</div>
                  <div className="font-mono-num text-[11px] text-[#687386]">
                    {m.slug || m.id} · {m.provenance || 'MANUAL_ENTRY'}
                  </div>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${m.status === 'LIVE' ? 'bg-[#FF4545]/18 text-[#FF5E5E]' : 'bg-[#1B2635] text-[#98A3B3]'}`}>
                  {m.status}
                </span>
              </div>
            ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[#223044] bg-[#151E2B] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#F5F7FA]">Users ({filteredUsers.length})</h2>
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Filter users…"
              aria-label="Filter users"
              className="w-36 rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-1 text-[11px] text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
            />
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {filteredUsers.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#687386]">No matching users.</p>
            ) : (
            filteredUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-lg bg-[#101722] px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#F5F7FA]">{u.displayName}</div>
                  <div className="truncate text-[#687386]">{u.email}</div>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${u.role === 'ADMIN' ? 'bg-[#F5C451]/15 text-[#F5C451]' : 'bg-[#35D0A0]/15 text-[#35D0A0]'}`}>
                  {u.role}
                </span>
              </div>
            ))
            )}
          </div>
        </section>
      </div>

      <ConfirmationDialog
        open={confirmPauseOpen}
        title="Pause live demo simulator?"
        description="Connected viewers will stop receiving new deliveries until you resume simulation."
        confirmLabel="Pause Simulator"
        tone="warning"
        onCancel={() => setConfirmPauseOpen(false)}
        onConfirm={() => {
          setConfirmPauseOpen(false);
          runSimAction('pause');
        }}
      />

      <ConfirmationDialog
        open={confirmResetOpen}
        title="Archive and reset demo match?"
        description="The existing demo match will be archived as COMPLETED (preserving all records) and a fresh live demo match will start from Innings 1."
        confirmLabel="Reset Demo"
        tone="danger"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          runSimAction('reset');
        }}
      />
    </div>
  );
}
