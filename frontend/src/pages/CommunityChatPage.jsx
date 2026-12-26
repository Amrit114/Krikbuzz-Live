import React, { useEffect, useState, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';
import { chatApi, matchApi } from '../services/api';
import { MatchSocketClient } from '../websocket/matchSocket';
import { useAuthStore } from '../store/authStore';
import PageHeader from '../components/ui/PageHeader';
import ChatPanel from '../components/features/ChatPanel';
import TeamBadge from '../components/ui/TeamBadge';

export default function CommunityChatPage() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState([]);
  const [selectedMatchKey, setSelectedMatchKey] = useState('demo');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [wsStatus, setWsStatus] = useState('connecting');
  const socketRef = useRef(null);

  useEffect(() => {
    matchApi.list().then(setMatches).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setMessages([]);
    setError('');

    chatApi.list(selectedMatchKey).then((list) => {
      if (active) setMessages(list);
    }).catch(() => {});

    socketRef.current?.disconnect();
    const client = new MatchSocketClient(selectedMatchKey, {
      onStatus: setWsStatus,
      onEvent: (ev) => {
        if (ev.type === 'chat') {
          setMessages((prev) => {
            if (prev.some((m) => m.id === ev.id)) return prev;
            return [...prev, { id: ev.id, userId: ev.userId, username: ev.username, text: ev.text, createdAt: ev.timestamp }];
          });
        }
      },
    });
    socketRef.current = client;
    client.connect();

    return () => {
      active = false;
      socketRef.current?.disconnect();
    };
  }, [selectedMatchKey]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setError('');
    setSending(true);
    try {
      await chatApi.send(selectedMatchKey, text.trim());
      setText('');
    } catch (err) {
      const code = err.response?.status;
      if (code === 422) {
        setError(`Blocked by moderation (HTTP 422): ${err.friendlyMessage}`);
      } else if (code === 429) {
        setError(`Rate limit exceeded (HTTP 429): ${err.friendlyMessage}`);
      } else {
        setError(err.friendlyMessage || 'Could not send message.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Compete · M5 Moderated Chat"
        title="Community Chat"
        description="Match-specific real-time chat rooms protected by sliding-window rate limiting (5 messages / 10 seconds) and fail-closed two-layer moderation."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Room Selector */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#687386]">
              Match Rooms
            </h2>
            <div className="space-y-2">
              {matches.length === 0 ? (
                <button
                  onClick={() => setSelectedMatchKey('demo')}
                  className="w-full rounded-lg border border-[#B6F23A]/40 bg-[#B6F23A]/10 px-3 py-2.5 text-left text-xs font-semibold text-[#F5F7FA]"
                >
                  IND vs AUS — Live Demo
                </button>
              ) : (
                matches.map((m) => {
                  const key = m.slug || String(m.id);
                  const active = key === selectedMatchKey;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMatchKey(key)}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-[#B6F23A]/50 bg-[#B6F23A]/10'
                          : 'border-[#223044] bg-[#101722] hover:border-[#35D0A0]/40'
                      }`}
                    >
                      <TeamBadge shortName={m.team1ShortName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#F5F7FA]">{m.title}</div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {m.status === 'LIVE' && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5263] animate-live-dot" />
                          )}
                          <span className={m.status === 'LIVE' ? 'text-[#FF5263] font-bold' : 'text-[#687386]'}>
                            {m.status}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4 space-y-2 text-xs text-[#98A3B3]">
            <div className="flex items-center gap-1.5 font-bold text-[#F5F7FA]">
              <ShieldCheck className="h-4 w-4 text-[#35D0A0]" /> Moderation Policy
            </div>
            <p className="leading-relaxed">
              Abusive, hateful, or spam messages are rejected with <span className="font-mono-num text-[#FF5263]">HTTP 422</span> and never saved or broadcast.
              Sending more than 5 messages in 10 seconds triggers <span className="font-mono-num text-[#FFB84D]">HTTP 429</span>.
            </p>
          </div>
        </aside>

        {/* Live Chat Panel */}
        <div className="lg:col-span-8">
          <ChatPanel
            messages={messages}
            user={user}
            wsStatus={wsStatus}
            value={text}
            onChange={setText}
            onSubmit={handleSend}
            sending={sending}
            error={error}
            heightClass="h-[580px]"
          />
        </div>
      </div>
    </div>
  );
}
