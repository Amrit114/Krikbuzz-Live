import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  History,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  Sparkles,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import { aiApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import AiInlineChart from '../components/charts/AiInlineChart';
import { useSpeechInput } from '../hooks/useSpeechInput';

export default function AiReviewStudio() {
  const { user } = useAuthStore();
  const [params] = useSearchParams();
  const initialMatchParam = params.get('match') || 'demo';

  const [historyMatches, setHistoryMatches] = useState([]);
  const [selectedMatchKey, setSelectedMatchKey] = useState(initialMatchParam);
  const [matchReview, setMatchReview] = useState(null);

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  // Viewpoint prediction form
  const [vpSubject, setVpSubject] = useState('MATCH_WINNER');
  const [vpText, setVpText] = useState('');
  const [vpTargetTeam, setVpTargetTeam] = useState('');
  const [vpBand, setVpBand] = useState('170-190');
  const [vpConfidence, setVpConfidence] = useState(70);
  const [vpReason, setVpReason] = useState('');
  const [vpSubmitting, setVpSubmitting] = useState(false);
  const [vpFeedback, setVpFeedback] = useState(null);
  const [myViewpoints, setMyViewpoints] = useState([]);
  const [consensus, setConsensus] = useState(null);

  const voice = useSpeechInput((text) => setChatInput(text));

  useEffect(() => {
    aiApi.historyMatches().then(setHistoryMatches).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedMatchKey) return;
    Promise.all([
      aiApi.matchReview(selectedMatchKey).catch(() => null),
      aiApi.matchConsensus(selectedMatchKey).catch(() => null),
    ]).then(([rev, cons]) => {
      setMatchReview(rev);
      setConsensus(cons);
      if (rev?.match?.team1Short) {
        setVpTargetTeam((prev) => prev || rev.match.team1Short);
      }
    });
  }, [selectedMatchKey]);

  useEffect(() => {
    if (!user) return;
    aiApi.listConversations().then((list) => {
      setConversations(list);
      if (list.length > 0 && !activeConvId) {
        setActiveConvId(list[0].id);
      }
    }).catch(() => {});
    aiApi.myViewpoints().then(setMyViewpoints).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || !activeConvId) return;
    aiApi.getConversationMessages(activeConvId).then(setMessages).catch(() => setMessages([]));
  }, [user, activeConvId]);

  const startNewConversation = async (matchKey = selectedMatchKey) => {
    if (!user) return;
    try {
      const conv = await aiApi.createConversation({
        matchKey,
        mode: matchKey === 'demo' ? 'LIVE_ANALYSIS' : 'MATCH_REVIEW',
      });
      setConversations((prev) => [conv, ...prev]);
      setActiveConvId(conv.id);
      const msgs = await aiApi.getConversationMessages(conv.id);
      setMessages(msgs);
    } catch {
      // ignore
    }
  };

  const handleSend = async (e, quickPrompt) => {
    if (e) e.preventDefault();
    const content = (quickPrompt || chatInput).trim();
    if (!content || !user) return;
    setSending(true);
    setChatInput('');
    try {
      let targetConv = activeConvId;
      if (!targetConv) {
        const created = await aiApi.createConversation({
          matchKey: selectedMatchKey,
          mode: selectedMatchKey === 'demo' ? 'LIVE_ANALYSIS' : 'MATCH_REVIEW',
        });
        setConversations((prev) => [created, ...prev]);
        setActiveConvId(created.id);
        targetConv = created.id;
      }
      const added = await aiApi.sendReviewMessage(targetConv, content);
      setMessages((prev) => [...prev, ...added]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmitViewpoint = async (e) => {
    e.preventDefault();
    if (!user || !vpText.trim()) return;
    setVpSubmitting(true);
    setVpFeedback(null);
    try {
      const saved = await aiApi.submitViewpoint({
        matchKey: selectedMatchKey,
        conversationId: activeConvId || null,
        subjectType: vpSubject,
        predictedViewpoint: vpText.trim(),
        targetTeamShort: vpSubject === 'MATCH_WINNER' ? vpTargetTeam : null,
        targetValue: vpSubject === 'TOTAL_SCORE_BAND' ? vpBand : null,
        confidencePct: vpConfidence,
        reasoning: vpReason.trim() || null,
      });
      setVpFeedback(saved);
      setVpText('');
      setVpReason('');
      setMyViewpoints((prev) => [saved, ...prev]);
      aiApi.matchConsensus(selectedMatchKey).then(setConsensus).catch(() => {});
    } catch (err) {
      setVpFeedback({ error: err.friendlyMessage || 'Could not save viewpoint' });
    } finally {
      setVpSubmitting(false);
    }
  };

  const quickPrompts = [
    'Review the powerplay vs death over phase run rates',
    'Show the head-to-head record from stored matches',
    'Who drove the biggest batting impact?',
    'What decided this match and what should I predict?',
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-violet-400" />
            AI Cricket Review &amp; Match History Studio
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Persistent multi-turn cricket review chat backed by stored match history, inline AI charts, and historical viewpoint alignment scoring.
          </p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="rounded-xl bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400"
          >
            Sign in to save chats &amp; viewpoints
          </Link>
        )}
      </div>

      {/* 3-Column Studio Workspace */}
      <div className="grid gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Previous Match History + Saved Conversations */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <History className="h-4 w-4 text-emerald-400" /> Matches &amp; History
              </h2>
            </div>

            <button
              onClick={() => setSelectedMatchKey('demo')}
              className={`w-full rounded-xl border p-3 text-left transition ${
                selectedMatchKey === 'demo'
                  ? 'border-emerald-500/60 bg-emerald-500/15'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-red-400">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-live-dot" /> Live Match
              </div>
              <div className="mt-1 text-xs font-bold text-white">IND vs AUS — Live Demo</div>
            </button>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {historyMatches.map((m) => {
                const key = m.slug || String(m.id);
                const selected = selectedMatchKey === key;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMatchKey(key)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-violet-500/60 bg-violet-500/15'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      {m.matchType} · COMPLETED
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-white">{m.title}</div>
                    <div className="mt-1 font-mono-num text-[11px] text-slate-300">
                      {m.innings1Score}
                    </div>
                    <div className="font-mono-num text-[11px] text-emerald-400">
                      {m.resultSummary}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Conversation History */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Saved Review Chats
              </h2>
              <button
                onClick={() => startNewConversation(selectedMatchKey)}
                disabled={!user}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 px-2 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/30 disabled:opacity-40"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" /> New
              </button>
            </div>
            {!user ? (
              <p className="text-[11px] text-slate-400">Sign in to keep persistent chat threads tied to match history.</p>
            ) : conversations.length === 0 ? (
              <p className="text-[11px] text-slate-400">Click "New" or send a question to start your first saved review chat.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveConvId(c.id)}
                    className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${
                      activeConvId === c.id
                        ? 'bg-violet-500/20 text-white ring-1 ring-violet-500/40'
                        : 'bg-slate-950/50 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="truncate font-semibold">{c.title}</div>
                    <div className="text-[10px] text-slate-400">
                      {c.messageCount} msgs · {c.mode}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN: Selected Match Review Snapshot + Persistent AI Review Chat */}
        <section className="xl:col-span-6 space-y-4">
          {matchReview && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-white">{matchReview.match.title}</h2>
                  <p className="text-xs text-emerald-400 font-medium">
                    {matchReview.match.reviewHeadline}
                  </p>
                </div>
                {matchReview.headToHead && (
                  <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono-num text-[11px] text-slate-200">
                    H2H {matchReview.headToHead.team1Short} {matchReview.headToHead.team1Wins}-
                    {matchReview.headToHead.team2Wins} {matchReview.headToHead.team2Short} · Avg 1st{' '}
                    {matchReview.headToHead.avgFirstInningsScore}
                  </div>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <AiInlineChart chart={matchReview.overComparisonChart} height={155} />
                <AiInlineChart chart={matchReview.phaseComparisonChart} height={155} />
              </div>
            </div>
          )}

          {/* Chat Thread */}
          <div className="flex h-[540px] flex-col rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  disabled={!user || sending}
                  onClick={() => handleSend(null, p)}
                  className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-violet-400 hover:text-white disabled:opacity-40"
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1 pb-3">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center px-6 text-slate-400 space-y-2">
                  <BarChart3 className="h-9 w-9 text-violet-400/70" />
                  <p className="text-sm font-semibold text-slate-200">
                    Ask anything about match reviews &amp; previous match history
                  </p>
                  <p className="text-xs max-w-md">
                    Every reply cites verified PostgreSQL match statistics, saves to your conversation history,
                    and attaches an interactive Recharts breakdown.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'USER' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm space-y-3 ${
                        m.role === 'USER'
                          ? 'bg-emerald-500 text-slate-950 font-medium'
                          : 'border border-slate-700/80 bg-slate-950/80 text-slate-100'
                      }`}
                    >
                      <p className="leading-relaxed whitespace-pre-line">{m.content}</p>
                      {m.role === 'ASSISTANT' && m.citedStats?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {m.citedStats.map((st, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-slate-800 px-2 py-0.5 font-mono-num text-[10px] text-emerald-300"
                            >
                              {st.label}: {st.value}
                            </span>
                          ))}
                        </div>
                      )}
                      {m.role === 'ASSISTANT' && m.chartPayload && (
                        <AiInlineChart chart={m.chartPayload} height={190} />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSend} className="mt-2 flex gap-2 border-t border-slate-800 pt-3">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={!user}
                placeholder={user ? 'Talk about match reviews, collapses, trends...' : 'Sign in to chat with AI Review Studio'}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none disabled:opacity-50"
              />
              {voice.supported && (
                <button
                  type="button"
                  onClick={voice.startListening}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                    voice.listening
                      ? 'border-red-500 bg-red-500/20 text-red-300 animate-pulse'
                      : 'border-slate-700 bg-slate-950 text-slate-300'
                  }`}
                >
                  {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}
              <button
                type="submit"
                disabled={!user || sending || !chatInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> {sending ? '...' : 'Send'}
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT COLUMN: Predict Your Viewpoint */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="rounded-2xl border border-violet-500/40 bg-gradient-to-br from-violet-950/35 to-slate-900 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-violet-200 flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-violet-300" /> Predict Your Viewpoint
            </h2>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              After reviewing match history, record your prediction &amp; reasoning. AI immediately scores how it aligns with stored historical data!
            </p>

            <form onSubmit={handleSubmitViewpoint} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Prediction Type</label>
                <select
                  value={vpSubject}
                  onChange={(e) => setVpSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                >
                  <option value="MATCH_WINNER">Match Winner</option>
                  <option value="TOTAL_SCORE_BAND">1st Innings Score Band</option>
                  <option value="TOP_SCORER">Top Scorer</option>
                  <option value="KEY_INSIGHT">Tactical Key Insight</option>
                </select>
              </div>

              {vpSubject === 'MATCH_WINNER' && matchReview?.match && (
                <div>
                  <label className="mb-1 block text-slate-400">Backed Team</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[matchReview.match.team1Short, matchReview.match.team2Short].map((short) => (
                      <button
                        type="button"
                        key={short}
                        onClick={() => setVpTargetTeam(short)}
                        className={`rounded-lg border py-1.5 font-bold ${
                          vpTargetTeam === short
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {short}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {vpSubject === 'TOTAL_SCORE_BAND' && (
                <div>
                  <label className="mb-1 block text-slate-400">Score Band</label>
                  <select
                    value={vpBand}
                    onChange={(e) => setVpBand(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                  >
                    <option value="0-149">Below 150</option>
                    <option value="150-169">150–169</option>
                    <option value="170-190">170–190</option>
                    <option value="191+">191+</option>
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-slate-400">Your Viewpoint</label>
                <input
                  value={vpText}
                  onChange={(e) => setVpText(e.target.value)}
                  required
                  placeholder="e.g. India will chase smoothly due to strong death-over SR"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 flex justify-between text-slate-400">
                  <span>Confidence</span>
                  <span className="font-mono-num text-emerald-300">{vpConfidence}%</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={vpConfidence}
                  onChange={(e) => setVpConfidence(Number(e.target.value))}
                  className="w-full accent-violet-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-400">Supporting Reasoning (optional)</label>
                <textarea
                  rows={2}
                  value={vpReason}
                  onChange={(e) => setVpReason(e.target.value)}
                  placeholder="Cite past phase stats or bowling match-ups..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <button
                type="submit"
                disabled={!user || vpSubmitting || !vpText.trim()}
                className="w-full rounded-xl bg-emerald-500 py-2.5 font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {vpSubmitting ? 'Scoring against history...' : 'Log Viewpoint Prediction'}
              </button>
            </form>

            {vpFeedback && (
              <div className={`rounded-xl border p-3 text-[11px] space-y-1 ${
                vpFeedback.error
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              }`}>
                {vpFeedback.error ? (
                  vpFeedback.error
                ) : (
                  <>
                    <div className="flex items-center justify-between font-bold">
                      <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span>
                      <span className="font-mono-num">Alignment {vpFeedback.alignmentScore}/100</span>
                    </div>
                    <p className="text-slate-200">{vpFeedback.aiHistoricalAssessment}</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Community & My Viewpoints */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Viewpoint Consensus ({consensus?.totalViewpoints || 0})
            </h3>
            {consensus?.winnerConsensus && (
              <div className="flex gap-2 font-mono-num text-[11px]">
                {Object.entries(consensus.winnerConsensus).map(([team, count]) => (
                  <div key={team} className="flex-1 rounded-lg bg-slate-950/70 px-2.5 py-2 text-center">
                    <div className="font-bold text-white">{team}</div>
                    <div className="text-emerald-400">{count} call(s)</div>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {(myViewpoints.length ? myViewpoints : consensus?.viewpoints || []).slice(0, 6).map((v) => (
                <div key={v.id} className="rounded-xl bg-slate-950/60 border border-slate-800 p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between font-mono-num">
                    <span className="text-violet-300 font-semibold">{v.subjectType}</span>
                    <span className="text-emerald-300">{v.alignmentScore}/100</span>
                  </div>
                  <p className="text-slate-200">{v.predictedViewpoint}</p>
                  <div className="text-[10px] text-slate-500">{v.outcomeStatus} · Conf {v.confidencePct}%</div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
