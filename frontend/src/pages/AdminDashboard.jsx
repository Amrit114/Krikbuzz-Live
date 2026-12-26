import React, { useEffect, useState } from 'react';
import { Shield, Play, Pause, RefreshCw, Activity, Users, Radio, Sparkles } from 'lucide-react';
import { adminApi, matchApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const loadAll = async () => {
    try {
      const [d, u, m] = await Promise.all([
        adminApi.dashboard(),
        adminApi.users(),
        matchApi.list(),
      ]);
      setDashboard(d);
      setUsers(u);
      setMatches(m);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'ADMIN role required to view this dashboard.');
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
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-3">
        <Shield className="mx-auto h-10 w-10 text-rose-400" />
        <h1 className="text-xl font-bold text-white">Restricted Admin Console</h1>
        <p className="text-sm text-slate-400">
          This route and its backing APIs require the <strong className="text-violet-300">ADMIN</strong> role enforced by Spring Security.
        </p>
      </div>
    );
  }

  const toggleSim = async (start) => {
    setActionMsg('');
    try {
      const res = start ? await adminApi.startSim('demo') : await adminApi.stopSim('demo');
      setActionMsg(res.message);
      await loadAll();
    } catch (err) {
      setError(err.friendlyMessage);
    }
  };

  const sim = dashboard?.simulator;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Shield className="h-6 w-6 text-violet-400" />
            Admin Operations Dashboard
          </h1>
          <p className="text-xs text-slate-400">Simulator control, WebSocket metrics, AI telemetry, and user management.</p>
        </div>
        <button
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">{error}</div>}
      {actionMsg && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">{actionMsg}</div>}

      {/* Simulator Control Card */}
      <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Radio className={`h-4 w-4 ${sim?.running ? 'text-emerald-400 animate-live-dot' : 'text-slate-500'}`} />
            <span className="font-bold text-white">Demo Match Simulator ({sim?.demoSlug || 'demo'})</span>
            <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${sim?.running ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
              {sim?.running ? 'RUNNING' : 'PAUSED'}
            </span>
          </div>
          <p className="font-mono-num text-xs text-slate-400">
            Interval: {sim?.intervalMs}ms · Simulated balls this uptime: {sim?.totalSimulatedBalls} · Last: {sim?.lastOutcome}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => toggleSim(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            <Play className="h-3.5 w-3.5" /> Start / Tick
          </button>
          <button
            onClick={() => toggleSim(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <Pause className="h-3.5 w-3.5" /> Pause
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      {dashboard && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Active WS Clients', value: dashboard.activeWebSocketClients, icon: Activity, color: 'text-emerald-400' },
            { label: 'Total Balls Stored', value: dashboard.totalBalls, icon: Radio, color: 'text-sky-400' },
            { label: 'Registered Users', value: dashboard.totalUsers, icon: Users, color: 'text-amber-400' },
            { label: 'AI Commentary', value: dashboard.commentaryGenerated, icon: Sparkles, color: 'text-violet-400' },
            { label: 'Predictions Made', value: dashboard.totalPredictions, icon: Activity, color: 'text-emerald-300' },
            { label: 'Review Chats', value: dashboard.aiReviewConversations, icon: Sparkles, color: 'text-violet-300' },
            { label: 'Viewpoint Calls', value: dashboard.viewpointPredictions, icon: Activity, color: 'text-sky-300' },
            { label: 'Chat Blocked (422)', value: dashboard.rejectedChatAttempts, icon: Shield, color: 'text-rose-400' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{stat.label}</span>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <div className="mt-2 font-mono-num text-3xl font-extrabold text-white">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Matches & Users */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Matches ({matches.length})</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {matches.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl bg-slate-950/60 px-3.5 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-white">{m.title}</div>
                  <div className="text-slate-400 font-mono-num">{m.slug || m.id} · {m.matchType}</div>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${m.status === 'LIVE' ? 'bg-red-500/20 text-red-300' : 'bg-slate-800 text-slate-300'}`}>
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Users ({users.length})</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl bg-slate-950/60 px-3.5 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-white">{u.displayName}</div>
                  <div className="text-slate-400">{u.email}</div>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${u.role === 'ADMIN' ? 'bg-violet-500/20 text-violet-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
