import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  CheckCircle2,
  Compass,
  History,
  MessageSquarePlus,
  Mic,
  MicOff,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react';
import { aiApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import PageHeader from '../components/ui/PageHeader';
import AiInlineChart from '../components/charts/AiInlineChart';
import ConfirmationDialog from '../components/ui/ConfirmationDialog';
import { AiTypingIndicator } from '../components/animations/CricketAnimations';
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
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState('');
  const [sending, setSending] = useState(false);

  // Viewpoint prediction state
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
    setChatError('');
    try {
      const conv = await aiApi.createConversation({
        matchKey,
        mode: matchKey === 'demo' ? 'LIVE_ANALYSIS' : 'MATCH_REVIEW',
      });
      setConversations((prev) => [conv, ...prev]);
      setActiveConvId(conv.id);
      const msgs = await aiApi.getConversationMessages(conv.id);
      setMessages(msgs);
    } catch (err) {
      setChatError(err.friendlyMessage || 'Could not create conversation.');
    }
  };

  const commitRename = async (id) => {
    if (!renameDraft.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      const updated = await aiApi.renameConversation(id, renameDraft.trim());
      setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setRenamingId(null);
    } catch (err) {
      setChatError(err.friendlyMessage || 'Could not rename conversation.');
    }
  };

  const confirmDeleteConversation = async () => {
    const id = deleteTargetId;
    setDeleteTargetId(null);
    if (!id) return;
    try {
      await aiApi.deleteConversation(id);
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConvId === id) {
          setActiveConvId(next[0]?.id || null);
          if (!next[0]) setMessages([]);
        }
        return next;
      });
    } catch (err) {
      setChatError(err.friendlyMessage || 'Could not delete conversation.');
    }
  };

  const handleSend = async (e, quickPrompt) => {
    if (e) e.preventDefault();
    const content = (quickPrompt || chatInput).trim();
    if (!content || !user) return;
    setSending(true);
    setChatError('');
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
    } catch (err) {
      setChatError(err.friendlyMessage || 'AI Analyst request failed.');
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
      setVpFeedback({ error: err.friendlyMessage || 'Could not save viewpoint.' });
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
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Intelligence · Grounded AI Analyst"
        title="AI Analyst & Match Review Studio"
        description="Persistent multi-turn cricket reviews grounded strictly in PostgreSQL match history, with inline Recharts visualizations and historical viewpoint alignment."
        actions={
          !user && (
            <Link
              to="/login"
              className="rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12]"
            >
              Sign in to save chats
            </Link>
          )
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-12">
        {/* LEFT: Match Context + Saved Conversations */}
        <aside className="space-y-4 xl:col-span-3">
          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2.5">
            <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A3B3]">
              <History className="h-3.5 w-3.5 text-[#35D0A0]" /> Match Context
            </h2>

            <button
              onClick={() => setSelectedMatchKey('demo')}
              className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                selectedMatchKey === 'demo'
                  ? 'border-[#B6F23A]/60 bg-[#B6F23A]/10'
                  : 'border-[#223044] bg-[#101722] hover:border-[#35D0A0]/40'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#FF5263]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5263] animate-live-dot" /> Live Match
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#F5F7FA]">IND vs AUS — Live Demo</div>
            </button>

            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {historyMatches.map((m) => {
                const key = m.slug || String(m.id);
                const selected = selectedMatchKey === key;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMatchKey(key)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border-[#35D0A0]/60 bg-[#35D0A0]/10'
                        : 'border-[#223044] bg-[#101722] hover:border-[#2F415B]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase text-[#687386]">
                      <span>{m.matchType} · Completed</span>
                      <span className="rounded bg-[#1B2635] px-1.5 py-0.5 text-[9px] text-[#FFB84D]">
                        {m.provenance === 'VERIFIED_IMPORT' ? 'Verified' : m.provenance === 'SIMULATED_DEMO' ? 'Simulated' : 'Seeded'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-[#F5F7FA]">{m.title}</div>
                    <div className="mt-1 font-mono-num text-[11px] text-[#35D0A0]">{m.resultSummary}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A3B3]">
                Conversation History
              </h2>
              <button
                onClick={() => startNewConversation(selectedMatchKey)}
                disabled={!user}
                className="inline-flex items-center gap-1 rounded-md border border-[#223044] bg-[#101722] px-2 py-1 text-[10px] font-bold text-[#B6F23A] hover:border-[#B6F23A]/50 disabled:opacity-40"
              >
                <MessageSquarePlus className="h-3 w-3" /> New
              </button>
            </div>
            {!user ? (
              <p className="text-[11px] text-[#687386]">Sign in to persist review conversations across sessions.</p>
            ) : conversations.length === 0 ? (
              <p className="text-[11px] text-[#687386]">Start a new thread or ask a question below.</p>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {conversations.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-lg px-3 py-2 text-xs transition ${
                      activeConvId === c.id
                        ? 'bg-[#B6F23A]/12 text-[#F5F7FA] ring-1 ring-inset ring-[#B6F23A]/35'
                        : 'bg-[#101722] text-[#98A3B3] hover:bg-[#1B2635]'
                    }`}
                  >
                    {renamingId === c.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(c.id);
                        }}
                        className="flex gap-1"
                      >
                        <input
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 rounded border border-[#223044] bg-[#080B12] px-2 py-1 text-xs text-[#F5F7FA]"
                        />
                        <button type="submit" className="rounded bg-[#B6F23A] px-2 py-1 text-[10px] font-bold text-[#080B12]">
                          Save
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveConvId(c.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate font-semibold">{c.title}</div>
                          <div className="font-mono-num text-[10px] text-[#687386]">
                            {c.messageCount} msgs · {c.mode}
                          </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label="Rename conversation"
                            onClick={() => {
                              setRenamingId(c.id);
                              setRenameDraft(c.title);
                            }}
                            className="rounded p-1 text-[#687386] hover:bg-[#1B2635] hover:text-[#F5F7FA]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete conversation"
                            onClick={() => setDeleteTargetId(c.id)}
                            className="rounded p-1 text-[#687386] hover:bg-[#FF5263]/15 hover:text-[#FF5263]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: Match Comparison Charts + Chat Thread */}
        <section className="min-w-0 space-y-4 xl:col-span-6">
          {matchReview && (
            <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#F5F7FA]">{matchReview.match.title}</h2>
                  <p className="text-xs font-medium text-[#35D0A0]">{matchReview.match.reviewHeadline}</p>
                </div>
                {matchReview.headToHead && (
                  <div className="rounded-md border border-[#223044] bg-[#101722] px-2.5 py-1 font-mono-num text-[11px] text-[#F5F7FA]">
                    H2H {matchReview.headToHead.team1Short} {matchReview.headToHead.team1Wins}–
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

          <div className="flex h-[540px] flex-col rounded-xl border border-[#223044] bg-[#151E2B] p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={!user || sending}
                  onClick={() => handleSend(null, p)}
                  className="rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-1.5 text-[11px] text-[#98A3B3] hover:border-[#B6F23A]/45 hover:text-[#F5F7FA] disabled:opacity-40"
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto pr-1 pb-2">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center space-y-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1B2635] text-[#B6F23A]">
                    <Bot className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-[#F5F7FA]">Grounded Cricket Intelligence</p>
                  <p className="max-w-md text-xs text-[#98A3B3] leading-relaxed">
                    Every answer cites verified PostgreSQL match statistics, saves to your thread history, and attaches an inline chart.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'USER' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[92%] space-y-2.5 rounded-xl px-4 py-3 text-xs sm:text-sm ${
                        m.role === 'USER'
                          ? 'bg-[#B6F23A] font-medium text-[#080B12]'
                          : 'border border-[#223044] bg-[#101722] text-[#F5F7FA]'
                      }`}
                    >
                      <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
                      {m.role === 'ASSISTANT' && m.citedStats?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {m.citedStats.map((st, idx) => (
                            <span
                              key={idx}
                              className="rounded border border-[#223044] bg-[#151E2B] px-2 py-0.5 font-mono-num text-[10px] text-[#35D0A0]"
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
              {sending && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#98A3B3]">
                  <AiTypingIndicator /> <span>Analyzing verified match data…</span>
                </div>
              )}
            </div>

            {chatError && (
              <div role="alert" className="mb-2 rounded-lg border border-[#FF5263]/40 bg-[#FF5263]/10 px-3 py-1.5 text-xs text-[#FF5263]">
                {chatError}
              </div>
            )}

            <form onSubmit={handleSend} className="mt-2 flex gap-2 border-t border-[#1B2534] pt-3">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={!user}
                placeholder={user ? 'Ask about match reviews, phase stats, or head-to-head trends…' : 'Sign in to chat'}
                className="min-w-0 flex-1 rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
              />
              {voice.supported && (
                <button
                  type="button"
                  onClick={voice.startListening}
                  aria-label="Voice input"
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    voice.listening
                      ? 'border-[#FF5263] bg-[#FF5263]/15 text-[#FF5263]'
                      : 'border-[#223044] bg-[#101722] text-[#98A3B3]'
                  }`}
                >
                  {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}
              <button
                type="submit"
                disabled={!user || sending || !chatInput.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#B6F23A] px-4 py-2 text-xs font-bold text-[#080B12] disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT: Viewpoint Predictions */}
        <aside className="space-y-4 xl:col-span-3">
          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-3">
            <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#B6F23A]">
              <Compass className="h-3.5 w-3.5" /> Predict Your Viewpoint
            </h2>
            <p className="text-[11px] leading-relaxed text-[#98A3B3]">
              Log your prediction after reviewing past matches. AI immediately scores alignment against stored history.
            </p>

            <form onSubmit={handleSubmitViewpoint} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-[#687386]">Prediction Type</label>
                <select
                  value={vpSubject}
                  onChange={(e) => setVpSubject(e.target.value)}
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-2 text-[#F5F7FA]"
                >
                  <option value="MATCH_WINNER">Match Winner</option>
                  <option value="TOTAL_SCORE_BAND">1st Innings Score Band</option>
                  <option value="TOP_SCORER">Top Scorer</option>
                  <option value="KEY_INSIGHT">Tactical Key Insight</option>
                </select>
              </div>

              {vpSubject === 'MATCH_WINNER' && matchReview?.match && (
                <div>
                  <label className="mb-1 block text-[#687386]">Backed Team</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[matchReview.match.team1Short, matchReview.match.team2Short].map((short) => (
                      <button
                        type="button"
                        key={short}
                        onClick={() => setVpTargetTeam(short)}
                        className={`rounded-lg border py-1.5 font-bold ${
                          vpTargetTeam === short
                            ? 'border-[#B6F23A] bg-[#B6F23A]/12 text-[#B6F23A]'
                            : 'border-[#223044] bg-[#101722] text-[#98A3B3]'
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
                  <label className="mb-1 block text-[#687386]">Score Band</label>
                  <select
                    value={vpBand}
                    onChange={(e) => setVpBand(e.target.value)}
                    className="w-full rounded-lg border border-[#223044] bg-[#101722] px-2.5 py-2 text-[#F5F7FA]"
                  >
                    <option value="0-149">Below 150</option>
                    <option value="150-169">150–169</option>
                    <option value="170-190">170–190</option>
                    <option value="191+">191+</option>
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[#687386]">Your Viewpoint</label>
                <input
                  value={vpText}
                  onChange={(e) => setVpText(e.target.value)}
                  required
                  placeholder="e.g. Chasing team holds edge in death overs"
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA] placeholder-[#687386]"
                />
              </div>

              <div>
                <label className="mb-1 flex justify-between text-[#687386]">
                  <span>Confidence</span>
                  <span className="font-mono-num text-[#B6F23A]">{vpConfidence}%</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={vpConfidence}
                  onChange={(e) => setVpConfidence(Number(e.target.value))}
                  className="w-full accent-[#B6F23A]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[#687386]">Reasoning (optional)</label>
                <textarea
                  rows={2}
                  value={vpReason}
                  onChange={(e) => setVpReason(e.target.value)}
                  placeholder="Reference historical run rate or bowling matchup…"
                  className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3 py-2 text-[#F5F7FA] placeholder-[#687386]"
                />
              </div>

              <button
                type="submit"
                disabled={!user || vpSubmitting || !vpText.trim()}
                className="w-full rounded-lg bg-[#35D0A0] py-2.5 font-bold text-[#080B12] hover:opacity-90 disabled:opacity-45"
              >
                {vpSubmitting ? 'Scoring…' : 'Save Viewpoint Prediction'}
              </button>
            </form>

            {vpFeedback && (
              <div
                className={`rounded-lg border p-3 text-[11px] space-y-1 ${
                  vpFeedback.error
                    ? 'border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FF5263]'
                    : 'border-[#35D0A0]/40 bg-[#35D0A0]/10 text-[#F5F7FA]'
                }`}
              >
                {vpFeedback.error ? (
                  vpFeedback.error
                ) : (
                  <>
                    <div className="flex items-center justify-between font-bold text-[#35D0A0]">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                      </span>
                      <span className="font-mono-num">Align {vpFeedback.alignmentScore}/100</span>
                    </div>
                    <p className="text-[#98A3B3]">{vpFeedback.aiHistoricalAssessment}</p>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A3B3]">
              Consensus ({consensus?.totalViewpoints || 0})
            </h3>
            {consensus?.winnerConsensus && (
              <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                {Object.entries(consensus.winnerConsensus).map(([team, count]) => (
                  <div key={team} className="rounded-lg bg-[#101722] px-2.5 py-2 text-center">
                    <div className="font-bold text-[#F5F7FA]">{team}</div>
                    <div className="text-[#35D0A0]">{count} call(s)</div>
                  </div>
                ))}
              </div>
            )}
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {(myViewpoints.length ? myViewpoints : consensus?.viewpoints || []).slice(0, 6).map((v) => (
                <div key={v.id} className="rounded-lg border border-[#223044] bg-[#101722] p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between font-mono-num">
                    <span className="font-semibold text-[#B6F23A]">{v.subjectType}</span>
                    <span className="text-[#F5C451]">{v.alignmentScore}/100</span>
                  </div>
                  <p className="text-[#F5F7FA]">{v.predictedViewpoint}</p>
                  <div className="text-[10px] text-[#687386]">{v.outcomeStatus} · Conf {v.confidencePct}%</div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <ConfirmationDialog
        open={Boolean(deleteTargetId)}
        title="Delete conversation?"
        description="This permanently removes the conversation and its stored messages from your account."
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteConversation}
      />
    </div>
  );
}
