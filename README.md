# Krikbuzz Live — Real-Time Cricket & AI Review Platform

Krikbuzz Live is a production-styled Java Full Stack monorepo featuring a live ball-by-ball cricket simulator, synchronized WebSocket replay-to-live handoff, over predictions & leaderboard, rate-limited & moderated fan chat, async AI commentary, zero-hallucination Ask the Match Q&A, **persistent AI Cricket Review & Match History Chat with inline charts**, **User Viewpoint Predictions**, and a responsive React PWA frontend.

## Monorepo Layout

```text
krikbuzz/
├── frontend/                  # React 19 + Vite + Tailwind v4 + Recharts + Zustand + PWA
├── backend/                   # Java 17 + Spring Boot 4.2 + PostgreSQL + Flyway + WebSocket
├── infrastructure/            # Docker Compose, Nginx reverse proxy, Redis config
├── load-tests/                # Grafana k6 50-client WebSocket load test
├── docs/                      # Architecture, ER diagram, API spec, Deployment, Testing
└── .github/workflows/ci.yml   # GitHub Actions CI for backend & frontend
```

## Key Features

- **M1 · Auth & RBAC**: Signup (`/api/auth/signup`, `/api/auth/register`), Login (`/api/auth/login`), BCrypt hashing, HS256 JWT via Spring Security OAuth2 Resource Server, strict `FAN` vs `ADMIN` enforcement.
- **M2 · Central Scoring Engine**: Accurate cricket scoring (legal balls, wides/no-balls/byes/leg-byes, overs notation, run rate `runs × 6 / legalBalls`, target/RRR, full batting/bowling scorecard, phase breakdowns, fall of wickets, estimated win probability).
- **M3 · Synchronized WebSocket & Replay**: `/ws?matchId=demo&since=N` with replay-to-live buffering boundary handoff, transactional outbox publishing after commit, strict per-match monotonic `sequence_no`, client-side deduplication, and REST recovery (`/api/matches/demo/balls?since=N`).
- **Always-Live Ball Simulator**: Single scheduled coordinator ticking every 3s for match `demo`, weighted realistic T20 outcomes, striker/bowler rotation, automatic innings transitions, historical archiving, and admin Start/Pause controls.
- **M4 · Over Predictions & Leaderboard**: `0-5`, `6-10`, `11+` buckets; atomic DB row lock (`over_prediction_locks`); unique `(user_id, match_id, innings_number, over_number)` constraint; 10/3/0 scoring (all runs including extras); live leaderboard & unlocked fan achievements.
- **M5 · Moderated Fan Chat**: Match-specific WebSocket chat, sliding-window rate limiter (`5 msgs / 10s` per user → HTTP 429 with `Retry-After`), two-layer moderation (deterministic filter + optional LLM moderation with fail-closed policy → HTTP 422 on abusive content).
- **M6 · Grounded AI Suite**:
  - Async ball-by-ball commentary (`commentaries`, unique per ball, never blocks live feed, grounded fallback when `GEMINI_API_KEY` is unset).
  - Zero-hallucination **Ask the Match** (intent classifier + trusted DB queries + honest out-of-scope refusal).
  - Automatic AI innings summaries & post-match reviews (`match_summaries`).
- **AI Cricket Review & Match History Studio (New)**:
  - Browse completed previous matches with full scorecards, phase breakdowns, and head-to-head statistics.
  - Persistent multi-turn AI review conversations (`ai_review_conversations` + `ai_review_messages`) stored in PostgreSQL.
  - Inline **Recharts** visualizations (`over_comparison`, `phase_comparison`, `head_to_head`, `batting_impact`) returned inside assistant responses alongside cited DB facts.
  - **Viewpoint Predictions** (`viewpoint_predictions`): submit your prediction (`MATCH_WINNER`, `TOTAL_SCORE_BAND`, `TOP_SCORER`, `KEY_INSIGHT`), confidence (0–100%), and reasoning; receive an immediate AI historical alignment score (0–100); pending viewpoints auto-resolve when live matches complete!
- **Bonus PWA & UX**: Service Worker + IndexedDB offline scorecard cache, Web Speech API voice input for Ask the Match / AI Review Chat, browser WICKET notification toggle.

## Quick Start (Local)

### 1. Start PostgreSQL (and optional Redis)
```powershell
docker compose -f infrastructure/docker-compose.yml up -d postgres redis
```

### 2. Run Backend (Java 17)
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
API runs on `http://localhost:8085`. Health check: `GET http://localhost:8085/api/health`.
Flyway runs `V1` and `V2` automatically and `DemoDataSeeder` seeds:
- Always-live match: `demo` (`IND vs AUS — Live Demo T20`)
- 3 completed historical matches (`ind-aus-t20-classic`, `aus-ind-t20-decider`, `eng-sa-t20-thriller`)
- 1 upcoming fixture (`ind-eng-t20-upcoming`)
- Seeded dev accounts:
  - Fan: `amrit@krikbuzz.live` / `Fan@12345`
  - Admin: `admin@krikbuzz.live` / `Admin@12345`

### 3. Run Frontend (Node 22+)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` and `/ws` directly to `localhost:8085`.

## Documentation

- [Architecture](docs/architecture.md)
- [Database ER Diagram](docs/database-er-diagram.md)
- [API Documentation](docs/api-documentation.md)
- [Deployment Guide](docs/deployment.md)
- [Testing & k6 Load Test](docs/testing-results.md)
