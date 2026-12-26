# Krikbuzz Live — Testing Strategy & Load Test Guide

## Automated Backend Unit Tests

Run locally:
```powershell
cd backend
.\mvnw.cmd test -Dtest=ScoringServiceTest,PredictionServiceTest,ChatRateLimiterAndModerationTest,QuestionClassifierTest
```

Covered invariants:
- Legal-ball overs formatting & true run-rate formula (`totalRuns * 6 / legalBalls`).
- Full `10 / 3 / 0` prediction scoring matrix across `0-5`, `6-10`, `11+` plus bucket validation.
- Per-user sliding-window chat rate limiter (`5 messages / 10 seconds`).
- Deterministic chat moderation blocking abusive/spam text while allowing friendly banter.
- Ask the Match intent classification & explicit `OUT_OF_SCOPE` anti-hallucination refusal.

## 50-Client WebSocket Load Test (Grafana k6)

```bash
k6 run -e WS_URL="ws://localhost:8085/ws?matchId=demo&since=0" load-tests/k6-websocket.js
```

Thresholds asserted:
- `ball_delivery_latency_ms p(99) < 1000`
- `duplicate_seq_events == 0`
- `missing_seq_gaps == 0`
- All 50 VUs complete WebSocket upgrade (`101 Switching Protocols`).
