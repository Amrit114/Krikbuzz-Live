function buildWsUrl(matchId, sinceSeq) {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured) {
    return `${configured}?matchId=${encodeURIComponent(matchId)}&since=${sinceSeq}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${sinceSeq}`;
}

export class MatchSocketClient {
  constructor(matchId, { onEvent, onStatus, initialSeq = 0 } = {}) {
    this.matchId = matchId;
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.lastSeq = initialSeq;
    this.seenSeqs = new Set();
    this.ws = null;
    this.closedManually = false;
    this.reconnectAttempt = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;
  }

  connect() {
    this.closedManually = false;
    const url = buildWsUrl(this.matchId, this.lastSeq);
    this.onStatus?.('connecting');

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.reconnectAttempt = 0;
      this.onStatus?.('live');
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send('ping');
        }
      }, 25000);
    };

    this.ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        if (data.type === 'pong') return;

        // Deduplicate ball events strictly by sequence number
        if (data.type === 'ball' && data.seq != null) {
          if (this.seenSeqs.has(data.seq)) return;
          this.seenSeqs.add(data.seq);
          if (data.seq > this.lastSeq) {
            this.lastSeq = data.seq;
          }
          // Bound memory on very long sessions
          if (this.seenSeqs.size > 2000) {
            const first = this.seenSeqs.values().next().value;
            this.seenSeqs.delete(first);
          }
        }

        this.onEvent?.(data);
      } catch {
        // Ignore malformed non-JSON frames
      }
    };

    this.ws.onclose = () => {
      clearInterval(this.pingTimer);
      if (!this.closedManually) {
        this.onStatus?.('reconnecting');
        this.scheduleReconnect();
      } else {
        this.onStatus?.('closed');
      }
    };

    this.ws.onerror = () => {
      // onclose will trigger reconnect
    };
  }

  setLastSeq(seq) {
    if (typeof seq === 'number' && seq > this.lastSeq) {
      this.lastSeq = seq;
    }
  }

  scheduleReconnect() {
    clearTimeout(this.reconnectTimer);
    const delay = Math.min(8000, 1000 * Math.pow(1.6, this.reconnectAttempt++));
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  disconnect() {
    this.closedManually = true;
    clearInterval(this.pingTimer);
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
