import ws from 'k6/ws';
import { check } from 'k6';
import { Trend, Counter } from 'k6/metrics';

const ballLatencyMs = new Trend('ball_delivery_latency_ms');
const duplicates = new Counter('duplicate_seq_events');
const gaps = new Counter('missing_seq_gaps');
const receivedBalls = new Counter('received_ball_events');

export const options = {
  vus: 50,
  duration: '30s',
  thresholds: {
    ball_delivery_latency_ms: ['p(99)<1000'],
    duplicate_seq_events: ['count==0'],
    missing_seq_gaps: ['count==0'],
  },
};

const WS_URL = __ENV.WS_URL || 'ws://localhost:8085/ws?matchId=demo&since=0';

export default function () {
  const seen = new Set();
  let lastSeq = null;

  const res = ws.connect(WS_URL, {}, (socket) => {
    socket.on('message', (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type !== 'ball') return;

      receivedBalls.add(1);
      if (seen.has(msg.seq)) {
        duplicates.add(1);
      } else {
        seen.add(msg.seq);
      }

      if (lastSeq !== null && msg.seq !== lastSeq + 1) {
        gaps.add(1);
      }
      lastSeq = msg.seq;

      if (msg.timestamp) {
        const latency = Date.now() - Date.parse(msg.timestamp);
        if (latency >= 0 && latency < 60000 && !msg.replayed) {
          ballLatencyMs.add(latency);
        }
      }
    });

    socket.setTimeout(() => {
      socket.close();
    }, 25000);
  });

  check(res, { 'WebSocket connected (101)': (r) => r && r.status === 101 });
}
