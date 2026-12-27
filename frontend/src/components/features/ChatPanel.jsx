import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Send, ShieldCheck } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';

function initials(name = 'F') {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function ChatPanel({
  messages = [],
  user,
  wsStatus,
  value,
  onChange,
  onSubmit,
  sending = false,
  error = '',
  heightClass = 'h-[460px]',
}) {
  const setComposingText = useUiStore((s) => s.setComposingText);
  const scrollRef = useRef(null);
  const endRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevCountRef = useRef(messages.length);
  const [unseenCount, setUnseenCount] = useState(0);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 90;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setUnseenCount(0);
    }
  };

  useEffect(() => {
    const added = messages.length - prevCountRef.current;
    prevCountRef.current = messages.length;
    if (added <= 0) {
      if (messages.length === 0) setUnseenCount(0);
      return;
    }
    if (isNearBottomRef.current) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } else {
      setUnseenCount((c) => c + added);
    }
  }, [messages.length]);

  useEffect(() => () => setComposingText(false), [setComposingText]);

  const jumpToBottom = () => {
    isNearBottomRef.current = true;
    setUnseenCount(0);
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  return (
    <div className={`relative flex flex-col rounded-xl border border-[#223044] bg-[#151E2B] overflow-hidden ${heightClass}`}>
      {/* Header strip */}
      <div className="flex items-center justify-between border-b border-[#1B2534] bg-[#101722] px-4 py-2.5 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#98A3B3]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#35D0A0]" />
          Moderated · Max 5 msgs / 10s
        </span>
        {wsStatus && (
          <span className="inline-flex items-center gap-1.5 font-mono-num text-[#687386]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                wsStatus === 'live' ? 'bg-[#35D0A0] animate-live-dot' : 'bg-[#FFB84D]'
              }`}
            />
            {wsStatus === 'live' ? 'Connected' : wsStatus}
          </span>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 space-y-2.5 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#687386]">
            No approved messages yet. Start the matchday conversation.
          </p>
        ) : (
          messages.map((m, idx) => {
            const mine = user && Number(user.id) === Number(m.userId);
            const isLast = idx === messages.length - 1;
            return (
              <div
                key={m.id}
                className={`${isLast ? 'animate-ball-pop ' : ''}flex items-start gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#223044] bg-[#1B2635] text-[10px] font-bold text-[#F5F7FA]">
                  {initials(m.username)}
                </span>
                <div
                  className={`max-w-[78%] rounded-xl border px-3 py-2 ${
                    mine
                      ? 'border-[#B6F23A]/35 bg-[#B6F23A]/10'
                      : 'border-[#223044] bg-[#101722]'
                  }`}
                >
                  <div className={`flex items-center gap-2 text-[10px] ${mine ? 'justify-end' : ''}`}>
                    <span className="font-bold text-[#35D0A0]">{m.username}</span>
                    <span className="font-mono-num text-[#687386]">
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-[#F5F7FA]">
                    {m.text}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Scroll-to-latest pill when user is reading older history */}
      {unseenCount > 0 && (
        <button
          type="button"
          onClick={jumpToBottom}
          className="animate-delivery-enter absolute bottom-16 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#B6F23A]/50 bg-[#121D30] px-3 py-1.5 text-[11px] font-bold text-[#B6F23A] shadow-lg hover:bg-[#19263D]"
        >
          <ArrowDown className="h-3 w-3" /> {unseenCount} new message{unseenCount === 1 ? '' : 's'}
        </button>
      )}

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="mx-3 mb-2 rounded-lg border border-[#FF5263]/40 bg-[#FF5263]/10 px-3 py-2 text-xs text-[#FF5263]"
        >
          {error}
        </div>
      )}

      {/* Input */}
      <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-[#1B2534] bg-[#101722] p-3">
        {user ? (
          <>
            <input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => setComposingText(true)}
              onBlur={() => setComposingText(false)}
              placeholder="Write a message to fans…"
              aria-label="Chat message"
              className="min-w-0 flex-1 rounded-lg border border-[#223044] bg-[#151E2B] px-3 py-2 text-xs text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !value.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#B6F23A] px-3.5 py-2 text-xs font-bold text-[#080B12] hover:opacity-90 disabled:opacity-45 transition"
            >
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </>
        ) : (
          <div className="flex w-full items-center justify-between text-xs text-[#98A3B3]">
            <span>Sign in to participate in fan chat.</span>
            <Link
              to="/login"
              className="rounded-lg bg-[#B6F23A] px-3 py-1.5 font-bold text-[#080B12]"
            >
              Log in
            </Link>
          </div>
        )}
      </form>
    </div>
  );
}
