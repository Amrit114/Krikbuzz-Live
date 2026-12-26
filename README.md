# Krikbuzz Live

**Real-time cricket match centre, ball-by-ball simulator, fan prediction arena, moderated community chat, and grounded AI cricket analyst — built with Java 17, Spring Boot, React, and PostgreSQL.**

![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200?logo=flyway&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?logo=docker&logoColor=white)

> **Repository:** https://github.com/Amrit114/Krikbuzz-Live  
> **Live Deployment Status:** Deployment configurations for **Vercel** (frontend), **Render** (backend), and **Neon** (PostgreSQL) are prepared in this repository, but no live deployed URL is currently verified or published.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features & Implementation Status](#key-features--implementation-status)
- [Screenshots & Application Preview](#screenshots--application-preview)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Folder Structure](#project-folder-structure)
- [Database Design](#database-design)
- [API Documentation](#api-documentation)
- [Prerequisites](#prerequisites)
- [Environment Variables & Configuration](#environment-variables--configuration)
- [Local Installation & Setup](#local-installation--setup)
- [Docker Setup](#docker-setup)
- [Deployment Guide (Neon, Render, Vercel)](#deployment-guide-neon-render-vercel)
- [Authentication & Security](#authentication--security)
- [Testing](#testing)
- [Performance & Reliability](#performance--reliability)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License & Acknowledgements](#license--acknowledgements)
- [Author & Repository](#author--repository)

---

## Project Overview

**Krikbuzz Live** is a full-stack cricket platform designed to demonstrate real-time event streaming, reliable WebSocket reconnects, transactional gamification, server-side authorization, and grounded AI assistance rather than basic CRUD operations.

Instead of relying on an external commercial cricket feed, the backend includes a continuous, single-coordinator **ball simulator** for the `demo` match so fans can watch live deliveries arrive automatically without refreshing the page. Around that live feed, Krikbuzz Live brings together:

- **Synchronized live scoring** with proper cricket rules (legal vs. illegal deliveries, overs from legal balls, run rate `totalRuns × 6 / legalBalls`, extras, wickets, and target/required run rate).
- **Reliable WebSocket delivery** backed by PostgreSQL persistence, a transactional outbox table, per-match monotonic sequence numbers, and a replay-to-live handoff buffer.
- **Interactive fan engagement** through over-by-over run predictions, a scored leaderboard, rate-limited & moderated live chat, and the **Cricket Arena** game hub.
- **Grounded AI features** that calculate authoritative statistics in SQL/Java first and use optional Google Gemini responses only for natural-language phrasing—never inventing scores or match history.

---

## Key Features & Implementation Status

Status legend used strictly throughout this document:
- **Implemented & unit-tested** — core logic verified by local JUnit tests.
- **Implemented (live/DB/E2E pending)** — code and builds exist; requires running PostgreSQL, live browser, or external API credentials to verify end-to-end.
- **Config only (not wired)** — configuration or container exists, not yet wired in application code.

| # | Feature Area | Status | What It Does & How It Works | Key Backend / Frontend Files |
| --- | --- | --- | --- | --- |
| 1 | **Live Cricket Match Centre** | Implemented (live/DB/E2E pending) | Displays live scoreboard, batting/bowling cards, recent balls, commentary feed, over summaries, and tabs for Scorecard, Commentary, Predictions, Leaderboard, Fan Chat, Ask the Match, and Analysis. | `MatchCentre.jsx`, `Scoreboard.jsx`, `MatchController.java` |
| 2 | **Real-Time Ball-by-Ball Updates** | Implemented & unit-tested (envelope); WS live replay pending | Native WebSocket endpoint `/ws?matchId=demo&since=N` with replay-to-live buffering boundary handoff, transactional `outbox_events` publishing after commit, client-side deduplication by `seq`, and REST recovery via `GET /api/matches/{matchKey}/balls?since=N`. | `MatchWebSocketHub.java`, `MatchWebSocketHandler.java`, `OutboxPublisherService.java`, `matchSocket.js` |
| 3 | **Live Scoreboard & Scorecard** | Implemented & unit-tested | Calculates overs strictly from legal deliveries, run rate as `(runs × 6) / legalBalls`, extras breakdown (`WD`, `NB`, `B`, `LB`), fall of wickets, phase stats, and estimated win probability. | `ScoringService.java`, `ScorecardDtos.java` |
| 4 | **Cricket Scoring Engine** | Implemented & unit-tested | Separates dot, single, double, triple, four, six, wicket, wide, no-ball, bye, and leg-bye logic from UI and AI code. | `BallService.java`, `ScoringService.java` |
| 5 | **Always-Live Match Simulator** | Implemented (live/DB/E2E pending) | Single scheduled coordinator ticking every `SIMULATOR_INTERVAL_MS` (default `3000` ms) for match slug `demo`, with weighted T20 outcomes, innings transitions, and admin Start / Stop / Reset controls. Clean production startup initializes `demo` via `LiveDemoBootstrapRunner` (`provenance = 'SIMULATED_DEMO'`) with no fake users or fake history. | `BallSimulatorService.java`, `LiveDemoBootstrapRunner.java` |
| 6 | **Authentication & Authorization (M1)** | Implemented & unit-tested | Email/password signup & login with BCrypt hashing, HS256 JWT via Spring Security OAuth2 Resource Server, `FAN` and `ADMIN` roles enforced in `SecurityConfig`, single-`ADMIN` bootstrap (`AdminBootstrapRunner` + DB partial unique index `uq_single_admin_role`), and forced password rotation (`POST /api/auth/change-password`, `ProfilePage.jsx`). | `AuthController.java`, `AuthService.java`, `SecurityConfig.java`, `AdminBootstrapRunner.java` |
| 7 | **Google OAuth 2.0 / OIDC Sign-In** | Implemented & unit-tested (live Google flow pending) | Frontend loads Google Identity Services (`VITE_GOOGLE_CLIENT_ID`). Backend cryptographically verifies RS256 ID tokens against Google's JWKS keys (`iss`, `aud`, `exp`, `email_verified=true`). Always assigns `Role.FAN` and rejects silent linking to existing `LOCAL` email accounts with HTTP `409`. | `GoogleTokenVerifierService.java`, `GoogleSignInButton.jsx` |
| 8 | **Over Prediction System (M4)** | Implemented & unit-tested | Fans pick `0-5`, `6-10`, or `11+` runs before an over starts. Enforces uniqueness via DB constraint `(user_id, match_id, innings_number, over_number)` and atomic lock rows (`over_prediction_locks`). Awards `10` (exact), `3` (adjacent), or `0` points (counting all runs including extras). | `PredictionService.java`, `PredictionController.java`, `PredictionsPage.jsx` |
| 9 | **Leaderboard & Achievements** | Implemented (live/DB/E2E pending) | Match-scoped ranked leaderboard, current-user rank lookup, prediction history, and unlocked achievement badges (`user_achievements`). | `LeaderboardService.java`, `AchievementService.java`, `LeaderboardPage.jsx` |
| 10 | **Real-Time Moderated Fan Chat (M5)** | Implemented & unit-tested | Match-specific chat persisted in PostgreSQL and broadcast over WebSocket. Sliding-window per-user rate limiter (`5 msgs / 10s` → HTTP `429` with `Retry-After`) plus deterministic + optional LLM moderation (HTTP `422` on rejection; fail-closed `503` when LLM fails and `AI_MODERATION_FAIL_CLOSED=true`). | `ChatService.java`, `ChatRateLimiter.java`, `ChatModerationService.java`, `CommunityChatPage.jsx` |
| 11 | **AI Commentary (M6)** | Implemented & unit-tested (fallback); live Gemini pending | Generates one line of commentary asynchronously per delivery so the live score feed never blocks on LLM latency. One commentary row per ball (`UNIQUE ball_id`). Falls back to deterministic delivery-grounded phrasing when `GEMINI_API_KEY` is unset. | `CommentaryService.java`, `LlmClientService.java` |
| 12 | **Ask the Match AI Assistant (M6)** | Implemented & unit-tested (refusal); live Gemini pending | Classifies user questions into deterministic intents, reads authoritative stats from PostgreSQL/`ScoringService`, and refuses out-of-scope questions before calling any LLM. | `QuestionClassifier.java`, `MatchAssistantService.java` |
| 13 | **Match History** | Implemented (live/DB/E2E pending) | Completed match archive with full scorecards, over summaries, head-to-head lookup, data provenance labels (`SIMULATED_DEMO`, `SEEDED_SYNTHETIC`, `VERIFIED_IMPORT`), and admin match import. Note: production DB starts with zero fake historical matches until imported or completed. | `MatchHistoryPage.jsx`, `MatchHistoryTable.jsx`, `AdminController.java` |
| 14 | **AI Cricket Analyst & Review Studio** | Implemented (live/DB/E2E pending) | Multi-turn persisted conversations (`ai_review_conversations`, `ai_review_messages`) with owner-only rename/delete, inline Recharts charts (`AiInlineChart.jsx`), and user **Viewpoint Predictions** (`viewpoint_predictions`) scored against stored match facts. | `AiReviewHistoryService.java`, `AiController.java`, `AiReviewStudio.jsx` |
| 15 | **Team & Player Analytics** | Implemented & unit-tested (team compare) | SQL-backed head-to-head team comparisons (wins, win %, average score, recent form) and player stat comparisons across stored completed matches. | `AnalyticsService.java`, `AnalyticsController.java`, `AnalyticsPage.jsx` |
| 16 | **Admin Dashboard** | Implemented (live/DB/E2E pending) | `ADMIN`-only operations: start/stop/reset `demo` simulator, create matches & update status, import verified historical matches, inspect user counts, view moderation logs, and inspect `audit_logs`. | `AdminController.java`, `AuditLogService.java`, `AdminDashboard.jsx` |
| 17 | **Krikbuzz Cricket Arena (Games)** | Implemented & unit-tested (scoring/classification); live gameplay pending | REST-backed entertainment games hub: **Hand Cricket** rooms (server-controlled turns; opponent pick hidden until both submit), **Cricket Quiz Battle** (15 MCC Laws/rules questions seeded in `V4`), **Predict the Next Ball**, **Cricket Challenge**, and Arena leaderboard/history. Entertainment only (no betting/wagering). | `ArenaService.java`, `ArenaController.java`, `ArenaPage.jsx` |
| 18 | **Responsive UI, Themes & Animations** | Implemented & built cleanly; browser QA pending | 4 persisted themes (`Stadium Dark`, `Classic Light`, `Midnight Neon`, `Royal Cricket`) with zero-FOUC inline theme loader, cricket SVG motion & boundary/wicket celebration overlays respecting `prefers-reduced-motion`, desktop sidebar + mobile bottom navigation, and lazy-loaded routes. | `preferencesStore.js`, `ThemeSwitcher.jsx`, `CricketAnimations.jsx`, `AppShell.jsx` |
| 19 | **PWA, Offline Cache & Voice Input** | Implemented & built cleanly; browser QA pending | Web app manifest (`manifest.webmanifest`), Service Worker caching static assets & match/history API responses (`sw.js`), IndexedDB snapshot cache (`offlineCache.js`), and optional browser Web Speech API input (`useSpeechInput.js`). | `sw.js`, `manifest.webmanifest`, `offlineCache.js`, `useSpeechInput.js` |
| 20 | **Redis Multi-Instance Pub/Sub** | Config only (not wired) | `redis:7-alpine` service exists in `infrastructure/docker-compose.yml` and `REDIS_ENABLED=false` exists in `application.yaml`, but no Redis Java client or pub/sub adapter is currently implemented. Run a single backend instance. | `infrastructure/docker-compose.yml`, `application.yaml` |

---

## Screenshots & Application Preview

No screenshot images are currently checked into the repository (the only bundled graphic asset is [`frontend/public/icon.svg`](frontend/public/icon.svg)).

To add real previews, run the app locally, capture screenshots at desktop (1440×900) and mobile (375×812), save them under `docs/screenshots/`, and uncomment the image tags below:

| Screen | Placeholder | Expected File Path |
| --- | --- | --- |
| Home Dashboard | _Screenshot pending — capture `/` with featured live match and navigation shell_ | `docs/screenshots/home.png` |
| Live Match Centre | _Screenshot pending — capture `/matches/demo` showing live scoreboard, recent balls, and commentary_ | `docs/screenshots/match-centre.png` |
| Predictions & Leaderboard | _Screenshot pending — capture `/predictions` and `/leaderboard`_ | `docs/screenshots/predictions.png` |
| AI Cricket Analyst | _Screenshot pending — capture `/ai-review` with conversation history and inline Recharts chart_ | `docs/screenshots/ai-analyst.png` |
| Cricket Arena | _Screenshot pending — capture `/arena` showing Hand Cricket & Quiz Battle_ | `docs/screenshots/arena.png` |
| Admin Dashboard | _Screenshot pending — capture `/admin` showing simulator controls and audit logs_ | `docs/screenshots/admin.png` |

---

## Technology Stack

Verified directly from [`backend/pom.xml`](backend/pom.xml), [`frontend/package.json`](frontend/package.json), Dockerfiles, and configuration files:

| Layer | Technologies | Purpose |
| --- | --- | --- |
| **Frontend** | React `19.1`, Vite `6.x`, React Router DOM `7.6`, Tailwind CSS `4.1` (`@tailwindcss/vite`), Zustand `5.0`, Axios `1.8`, Recharts `2.15`, Lucide React `0.511` | Responsive SPA, client routing, utility theming, lightweight auth/preference stores, HTTP interceptor with status-code error mapping, analytical charts, icons |
| **Backend** | Java `17`, Spring Boot `4.2.1`, Maven Wrapper (`mvnw` / `mvnw.cmd`), Spring WebMVC, Spring Data JPA (Hibernate), Spring Validation, Spring Actuator, Lombok, Jackson 3 (`tools.jackson.databind`) | Core modular monolith REST API, domain services, transactional scoring, Bean Validation, `/actuator/health` & `/actuator/metrics` |
| **Database** | PostgreSQL `17`, Flyway (`spring-boot-starter-flyway` + `flyway-database-postgresql`), HikariCP | Persistent relational storage, versioned non-destructive SQL migrations (`V1`–`V5`), connection pooling (`ddl-auto: validate`) |
| **Authentication** | Spring Security, Spring Security OAuth2 Resource Server (`NimbusJwtDecoder`), BCrypt, Google Identity Services (OIDC) | HS256 JWT issuance/validation, server-side `FAN`/`ADMIN` RBAC, RS256 Google ID-token verification via Google JWKS |
| **Real-Time Communication** | Spring WebSocket (`TextWebSocketHandler`), native browser `WebSocket`, transactional `outbox_events` | Persistent match streams at `/ws?matchId={id}&since={seq}` with synchronized replay-to-live handoff |
| **AI Integration** | Java `HttpClient` calling Google Gemini REST API (`gemini-2.0-flash` default) | Optional natural-language commentary, moderation layer, and grounded answer phrasing (deterministic fallback when `GEMINI_API_KEY` is blank) |
| **DevOps & Tooling** | Docker (multi-stage `eclipse-temurin:17` & `node:22-alpine` / `nginx:1.27-alpine`), Docker Compose, GitHub Actions (`ci.yml`), Grafana k6 script (`load-tests/k6-websocket.js`) | Containerized builds, local database orchestration, CI test/build pipeline, WebSocket load testing script |
| **Deployment Targets** | Vercel (`frontend/vercel.json`), Render (`backend/Dockerfile`), Neon PostgreSQL (`sslmode=require`) | Target production topology (configured in repo; **not yet deployed or live-verified**) |

---

## System Architecture

Krikbuzz Live uses a **modular monolith** Spring Boot backend paired with a lazy-loaded React SPA and PostgreSQL database:

```mermaid
flowchart TD
    User["Fan / Admin Browser"] --> FE["React 19 + Vite SPA\n(AppShell, Zustand, Recharts, SW/IDB)"]
    FE -->|"HTTPS REST API\n(JWT Bearer)"| SEC["Spring Security\n(JWT + RBAC + CORS)"]
    FE -->|"WebSocket /ws\n(?matchId=demo&since=N)"| WS["MatchWebSocketHandler\n& MatchWebSocketHub"]
    FE -.->|"OIDC ID Token"| GIS["Google Identity Services"]
    SEC --> CTRL["Spring Boot Controllers\n(14 Modules)"]
    CTRL --> SVC["Domain Services\n(Scoring, Predictions, Chat, Arena, Analytics, AI)"]
    SIM["BallSimulatorService\n(@Scheduled 3s tick)"] --> SVC
    SVC --> DB[("PostgreSQL 17\n(Flyway V1-V5)")]
    SVC --> OUT["Transactional Outbox\n(outbox_events)"]
    OUT -->|"After DB Commit"| WS
    SVC --> AI["LlmClientService\n(Optional Gemini API / Fallback)"]
    SEC -.->|"JWKS RS256 Verify"| JWKS["Google OAuth2 JWKS"]
```

### Key Architectural Flows
- **Synchronized WebSocket Replay-to-Live Handoff:**
  1. Client connects to `/ws?matchId=demo&since=<lastSeq>`.
  2. `MatchWebSocketHub` registers the session in `REPLAYING` mode *before* reading `MAX(sequence_no)` so concurrent live deliveries are buffered.
  3. Persisted deliveries with `since < sequence_no <= boundarySeq` are replayed in ascending order.
  4. Buffered events strictly greater than the last replayed sequence are drained and deduplicated, then the session switches atomically to `LIVE`.
  5. Client `MatchSocketClient` keeps a bounded `Set` of seen sequence numbers and auto-reconnects with exponential backoff.
- **Outbox Event Publishing:** Ball deliveries, commentary, chat messages, prediction lock/score events, and leaderboard updates are written to `outbox_events` inside the database transaction and dispatched after commit (with a 5-second retry sweeper for `PENDING` rows).
- **Grounded AI Flow:** `QuestionClassifier` maps questions to fixed intents → PostgreSQL/`ScoringService` computes authoritative numbers → optional Gemini API formats prose from verified facts only. Out-of-scope questions return a grounded refusal without invoking the LLM.
- **Deployment Topology (Target):** Vercel (HTTPS/WSS static SPA) → Render (single-instance always-on Docker container honoring `$PORT`) → Neon (PostgreSQL 17 over SSL JDBC).

More detail: [`docs/architecture.md`](docs/architecture.md).

---

## Project Folder Structure

Generated from the actual repository layout (excluding build outputs `target/`, `dist/`, `node_modules/`, and IDE metadata):

```text
krikbuzz/
├── .github/workflows/ci.yml       # GitHub Actions: Maven unit tests + package + Vite build
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example               # Production/local backend environment variable template
│   ├── Dockerfile                 # Multi-stage Temurin 17 JDK -> JRE container (uses $PORT)
│   ├── docker-compose.yml         # Legacy local PostgreSQL-only Compose file
│   ├── mvnw / mvnw.cmd            # Maven Wrapper (use this instead of global mvn)
│   ├── pom.xml                    # Spring Boot 4.2.1, Java 17 dependencies
│   └── src/
│       ├── main/java/com/krikbuzz/backend/
│       │   ├── admin/             # AdminController, AuditLog entity/repo/service
│       │   ├── ai/                # LlmClientService, CommentaryService, MatchAssistantService,
│       │   │                      # ChatModerationService, MatchSummaryService, AiReviewHistoryService
│       │   ├── analytics/         # Team & player SQL comparisons
│       │   ├── arena/             # Hand Cricket, Quiz Battle, Next-Ball Predictions, Challenge
│       │   ├── auth/              # AuthController, AuthService, JwtService, GoogleTokenVerifierService
│       │   ├── chat/              # ChatController, ChatService, ChatRateLimiter
│       │   ├── common/            # HealthController, GlobalExceptionHandler, custom exceptions
│       │   ├── config/            # SecurityConfig, WebSocketConfig, AsyncConfig,
│       │   │                      # AdminBootstrapRunner, LiveDemoBootstrapRunner, DemoDataSeeder (dev)
│       │   ├── cricket/           # team/, player/, match/, innings/, ball/ modules
│       │   ├── leaderboard/       # LeaderboardService
│       │   ├── prediction/        # PredictionController, PredictionService, OverPredictionLock
│       │   ├── scoring/           # ScoringService, ScorecardDtos
│       │   ├── simulator/         # BallSimulatorService
│       │   ├── user/              # User entity/repo, UserController, AchievementService
│       │   └── websocket/         # MatchWebSocketHandler, MatchWebSocketHub, OutboxPublisherService
│       ├── main/resources/
│       │   ├── application.yaml
│       │   ├── application-dev.yaml
│       │   ├── application-test.yaml
│       │   ├── application-prod.yaml
│       │   └── db/migration/
│       │       ├── V1__create_core_schema.sql
│       │       ├── V2__krikbuzz_live_platform.sql
│       │       ├── V3__audit_and_provenance.sql
│       │       ├── V4__cricket_arena_games.sql
│       │       └── V5__google_oauth_and_single_admin.sql
│       └── test/java/com/krikbuzz/backend/
│           ├── BackendApplicationTests.java
│           ├── ai/                # AiGroundingAndCommentaryTest, QuestionClassifierTest
│           ├── analytics/         # AnalyticsServiceTest
│           ├── arena/             # ArenaServiceTest
│           ├── auth/service/      # GoogleAuthAndPasswordTest
│           ├── chat/              # ChatRateLimiterAndModerationTest
│           ├── cricket/           # BallControllerContractTest
│           ├── prediction/        # PredictionServiceTest
│           └── scoring/           # ScoringServiceTest
├── docs/
│   ├── api-documentation.md
│   ├── architecture.md
│   └── database-er-diagram.md
├── frontend/
│   ├── .env.example               # Frontend Vite env var template
│   ├── Dockerfile                 # Multi-stage Node 22 build -> Nginx 1.27 SPA server
│   ├── index.html                 # Inline zero-FOUC theme script & fonts
│   ├── nginx.conf                 # SPA fallback + /api and /ws proxy (Docker mode)
│   ├── package.json
│   ├── vercel.json                # SPA rewrite rule for Vercel
│   ├── vite.config.js             # Dev proxy: /api & /ws -> localhost:8085
│   ├── public/
│   │   ├── icon.svg
│   │   ├── manifest.webmanifest
│   │   └── sw.js
│   └── src/
│       ├── App.jsx                # Lazy-loaded React Router v7 routes
│       ├── index.css              # Design tokens & 4 theme definitions + keyframes
│       ├── components/
│       │   ├── animations/        # CricketAnimations, StadiumHeroBanner
│       │   ├── auth/              # GoogleSignInButton
│       │   ├── charts/            # AiInlineChart (Recharts)
│       │   ├── common/            # BallBadge
│       │   ├── features/          # ChatPanel, LeaderboardTable, MatchHistoryTable, PredictionCard
│       │   ├── layout/            # AppShell, AppSidebar, TopHeader, MobileNavigation
│       │   ├── match/             # CommentaryFeed, LiveMatchCard, Scoreboard
│       │   └── ui/                # Reusable cards, states, filters, ThemeSwitcher, dialogs
│       ├── hooks/                 # useSpeechInput
│       ├── pages/                 # 14 route pages (Home, LiveMatchesPage, MatchCentre, ...)
│       ├── services/api.js        # Centralized Axios client & status-code error mapping
│       ├── store/                 # authStore, preferencesStore (Zustand)
│       ├── utils/offlineCache.js  # IndexedDB snapshot helper
│       └── websocket/matchSocket.js
├── infrastructure/
│   ├── docker-compose.yml         # Full local stack (postgres, redis, backend, frontend)
│   ├── nginx/default.conf
│   └── redis/redis.conf
└── load-tests/
    └── k6-websocket.js            # 50-VU k6 WebSocket latency/gap/duplicate check
```

---

## Database Design

PostgreSQL `17` is the sole primary database. Hibernate runs with `spring.jpa.hibernate.ddl-auto=validate`, so every schema change is managed through ordered **Flyway** migrations:

| Migration | Purpose |
| --- | --- |
| `V1__create_core_schema.sql` | Core tables: `users`, `teams`, `players`, `cricket_matches`, `match_innings`, `ball_events` |
| `V2__krikbuzz_live_platform.sql` | `SMALLINT` column alignment on `ball_events`, match `slug`/`winner_team_id`, plus `outbox_events`, `over_prediction_locks`, `predictions`, `chat_messages`, `commentaries`, `match_summaries`, `ai_review_conversations`, `ai_review_messages`, `viewpoint_predictions`, `user_achievements` |
| `V3__audit_and_provenance.sql` | Adds `cricket_matches.provenance` and creates `audit_logs` |
| `V4__cricket_arena_games.sql` | `hand_cricket_rooms`, `hand_cricket_turns`, `quiz_questions` (seeded with 15 cricket rules questions), `quiz_matches`, `quiz_answers`, `ball_predictions` |
| `V5__google_oauth_and_single_admin.sql` | Adds `google_subject UNIQUE`, `auth_provider` CHECK (`LOCAL`/`GOOGLE`), `email_verified`, `must_change_password`, and partial unique index `uq_single_admin_role ON users ((role)) WHERE role = 'ADMIN'` |

```mermaid
erDiagram
    USERS ||--o{ PREDICTIONS : submits
    USERS ||--o{ CHAT_MESSAGES : sends
    USERS ||--o{ USER_ACHIEVEMENTS : unlocks
    USERS ||--o{ AI_REVIEW_CONVERSATIONS : owns
    USERS ||--o{ VIEWPOINT_PREDICTIONS : logs
    USERS ||--o{ HAND_CRICKET_ROOMS : hosts
    USERS ||--o{ QUIZ_MATCHES : plays
    USERS ||--o{ BALL_PREDICTIONS : submits
    TEAMS ||--o{ PLAYERS : employs
    TEAMS ||--o{ CRICKET_MATCHES : competes_in
    CRICKET_MATCHES ||--o{ MATCH_INNINGS : contains
    CRICKET_MATCHES ||--o{ BALL_EVENTS : records
    CRICKET_MATCHES ||--o{ OUTBOX_EVENTS : emits
    CRICKET_MATCHES ||--o{ OVER_PREDICTION_LOCKS : locks
    CRICKET_MATCHES ||--o{ PREDICTIONS : tracks
    CRICKET_MATCHES ||--o{ CHAT_MESSAGES : hosts
    CRICKET_MATCHES ||--o{ MATCH_SUMMARIES : summarizes
    MATCH_INNINGS ||--o{ BALL_EVENTS : includes
    BALL_EVENTS ||--o| COMMENTARIES : describes
    AI_REVIEW_CONVERSATIONS ||--o{ AI_REVIEW_MESSAGES : stores
    HAND_CRICKET_ROOMS ||--o{ HAND_CRICKET_TURNS : logs
    QUIZ_MATCHES ||--o{ QUIZ_ANSWERS : records
    QUIZ_QUESTIONS ||--o{ QUIZ_ANSWERS : answered_by
```

Key integrity constraints enforced directly in PostgreSQL:
- `ball_events`: `UNIQUE (match_id, sequence_no)` and `UNIQUE (innings_id, over_number, delivery_in_over)` with composite FK `(innings_id, match_id) -> match_innings(id, match_id)`.
- `predictions`: `UNIQUE (user_id, match_id, innings_number, over_number)`.
- `commentaries`: `ball_id UNIQUE` (at most one commentary per ball).
- `users`: `google_subject UNIQUE` and partial unique index `uq_single_admin_role` allowing at most **one `ADMIN` row**.

More detail: [`docs/database-er-diagram.md`](docs/database-er-diagram.md).

---

## API Documentation

All `{matchKey}` path parameters accept either a match slug (e.g., `demo`) or a numeric ID.

### Health & Authentication

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Returns `{ "status": "ok" }` | Public |
| `GET` | `/api/protected` | Verifies JWT auth works | Authenticated |
| `POST` | `/api/auth/register` | Registers `FAN`, returns confirmation DTO | Public |
| `POST` | `/api/auth/signup` | Registers `FAN`, returns JWT + user summary | Public |
| `POST` | `/api/auth/login` | Authenticates `LOCAL` user, returns JWT | Public |
| `POST` | `/api/auth/google` | Verifies Google OIDC ID token (RS256); creates/signs in `FAN` (`409` on `LOCAL` email collision) | Public |
| `POST` | `/api/auth/change-password` | Rotates password for `LOCAL` user & clears `mustChangePassword` | `FAN` / `ADMIN` |

### Users

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | Current user profile | `FAN` / `ADMIN` |
| `GET` | `/api/users/me/achievements` | Unlocked user achievements | `FAN` / `ADMIN` |
| `GET` | `/api/users/me/predictions` | User's over prediction history | `FAN` / `ADMIN` |
| `GET` | `/api/users/me/leaderboard-position` | Current user's rank (`?matchId=demo`) | `FAN` / `ADMIN` |

### Matches, Teams, Players & Ball-by-Ball Data

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `GET` | `/api/matches` | List matches (optional `?status=LIVE\|SCHEDULED\|COMPLETED`) | Public |
| `GET` | `/api/matches/{matchKey}` | Match details | Public |
| `GET` | `/api/matches/{matchKey}/scorecard` | Full batting/bowling/phase/win-prob scorecard | Public |
| `POST` | `/api/matches` | Create a match | `ADMIN` |
| `PUT` | `/api/matches/{id}` | Update match | `ADMIN` |
| `PATCH` | `/api/matches/{id}/status` | Update match status | `ADMIN` |
| `GET` | `/api/matches/{matchId}/innings` | List innings for match | Public |
| `GET` | `/api/innings/{inningsId}` | Get innings details | Public |
| `POST` | `/api/matches/{matchId}/innings` | Create innings | `ADMIN` |
| `PATCH` | `/api/innings/{inningsId}/complete` | Complete innings | `ADMIN` |
| `GET` | `/api/matches/{matchKey}/balls?since=0` | Persisted balls after `since` in `{ matchId, since, count, balls }` envelope | Public |
| `GET` | `/api/innings/{inningsId}/balls` | Balls for an innings | Public |
| `POST` | `/api/innings/{inningsId}/balls` | Record a delivery | `ADMIN` |
| `GET` | `/api/teams`, `/api/teams/{id}` | List/get teams | Public |
| `POST` / `PUT` | `/api/teams`, `/api/teams/{id}` | Create/update team | `ADMIN` |
| `GET` | `/api/players`, `/api/players/{id}` | List/get players (optional `?teamId=`) | Public |
| `POST` / `PUT` | `/api/players`, `/api/players/{id}` | Create/update player | `ADMIN` |

### Predictions, Leaderboard & Chat

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `POST` | `/api/matches/{matchKey}/predictions` | Submit over prediction (`0-5`, `6-10`, `11+`) | `FAN` / `ADMIN` |
| `GET` | `/api/matches/{matchKey}/predictions/state` | Current over prediction lock/countdown state | Public |
| `GET` | `/api/matches/{matchKey}/predictions/me` | Current user's predictions for the match | `FAN` / `ADMIN` |
| `GET` | `/api/matches/{matchKey}/leaderboard` | Ranked fan leaderboard (`10 / 3 / 0` pts) | Public |
| `POST` | `/api/matches/{matchKey}/chat` | Send chat message (`429` rate limit, `422` moderation) | `FAN` / `ADMIN` |
| `GET` | `/api/matches/{matchKey}/chat` | Recent approved chat messages | Public |

### AI Assistant, Match History, Review Studio & Analytics

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `POST` | `/api/matches/{matchKey}/ask` | Grounded Q&A on match data | `FAN` / `ADMIN` |
| `GET` | `/api/matches/{matchKey}/commentary` | AI ball-by-ball commentary list | Public |
| `GET` | `/api/matches/{matchKey}/summaries` | Innings & post-match summaries | Public |
| `GET` | `/api/history/matches` | Completed match history cards | Public |
| `GET` | `/api/history/matches/{matchKey}/review` | Review payload with chart data & H2H | Public |
| `GET` | `/api/history/head-to-head?team1=IND&team2=AUS` | Stored head-to-head statistics | Public |
| `GET` | `/api/analytics/compare/teams?team1=IND&team2=AUS` | Verified SQL team comparison | Public |
| `GET` | `/api/analytics/compare/players?playerIds=1,2` | Verified SQL player comparison | Public |
| `POST` / `GET` | `/api/ai-review/conversations` | Create / list user's review chats | `FAN` / `ADMIN` |
| `GET` / `POST` | `/api/ai-review/conversations/{id}/messages` | Get / send message (returns inline chart spec) | `FAN` / `ADMIN` |
| `PATCH` / `DELETE` | `/api/ai-review/conversations/{id}` | Rename / delete conversation (owner only) | `FAN` / `ADMIN` |
| `POST` | `/api/ai-review/viewpoints` | Save viewpoint prediction & alignment score | `FAN` / `ADMIN` |
| `GET` | `/api/ai-review/viewpoints/me` | Current user's viewpoint history | `FAN` / `ADMIN` |
| `GET` | `/api/ai-review/viewpoints/match/{matchKey}` | Community viewpoint consensus | Public |

### Cricket Arena & Admin

| Method | Endpoint | Description | Authentication |
| --- | --- | --- | --- |
| `POST` / `GET` | `/api/arena/hand-cricket/rooms` | Create / list open Hand Cricket rooms | `FAN` / `ADMIN` |
| `POST` | `/api/arena/hand-cricket/quick-match` | Join open room or create new room | `FAN` / `ADMIN` |
| `GET` | `/api/arena/hand-cricket/rooms/{code}` | Room state (opponent pick masked until turn resolves) | `FAN` / `ADMIN` |
| `POST` | `/api/arena/hand-cricket/rooms/{code}/join\|toss\|play\|rematch` | Join room, choose `BAT`/`BOWL`, play `1`–`6`, rematch | `FAN` / `ADMIN` |
| `POST` | `/api/arena/quiz/start` & `/api/arena/quiz/{id}/answer` | Start quiz & submit verified answers | `FAN` / `ADMIN` |
| `POST` / `GET` | `/api/arena/next-ball/predict`, `/api/arena/next-ball/me` | Next-ball entertainment predictions | `FAN` / `ADMIN` |
| `GET` / `POST` | `/api/arena/challenge/question`, `/api/arena/challenge/check` | Cricket challenge trivia | `FAN` / `ADMIN` |
| `GET` | `/api/arena/leaderboard` | Arena leaderboard | Public |
| `GET` | `/api/arena/history` | User's Arena match history | `FAN` / `ADMIN` |
| `POST` | `/api/matches/{matchKey}/simulate`, `/stop`, `/reset` | Start, pause, or reset simulator | `ADMIN` |
| `POST` | `/api/admin/history/import` | Import verified historical match | `ADMIN` |
| `GET` | `/api/admin/access-check`, `/dashboard`, `/audit-logs`, `/users`, `/moderation` | Admin status, metrics, audit logs, users, moderation | `ADMIN` |

### Sample JSON Payloads

`GET /api/matches/demo/balls?since=10` response envelope:
```json
{
  "matchId": "demo",
  "since": 10,
  "count": 1,
  "balls": [
    {
      "sequenceNo": 11,
      "overNumber": 1,
      "deliveryInOver": 5,
      "batterRuns": 4,
      "extras": 0,
      "totalRuns": 4,
      "extraType": "NONE",
      "wicket": false,
      "displayText": "4"
    }
  ]
}
```

### WebSocket Protocol (`/ws?matchId=demo&since=10`)

- Send `"ping"` → server responds `{"type":"pong"}`.
- Emitted server event types: `ball`, `commentary`, `chat`, `prediction_locked`, `prediction_scored`, `leaderboard_updated`, `sync_complete`, `error` (plus simulator state events from `BallSimulatorService`).

Example `ball` event payload (matches keys emitted by `BallService.java`):
```json
{
  "type": "ball",
  "matchId": "demo",
  "numericMatchId": 1,
  "innings": 1,
  "seq": 11,
  "over": 1,
  "ball": 5,
  "runs": 4,
  "batterRuns": 4,
  "extras": 0,
  "extraType": "NONE",
  "legalDelivery": true,
  "wicket": false,
  "strikerName": "IND Batter 1",
  "bowlerName": "AUS Bowler 1",
  "totalRuns": 16,
  "wickets": 0,
  "legalBalls": 11,
  "overs": "1.5",
  "runRate": 8.73,
  "inningsCompleted": false,
  "timestamp": "2026-12-27T00:00:00Z"
}
```

Full reference: [`docs/api-documentation.md`](docs/api-documentation.md).

---

## Prerequisites

| Tool | Version / Requirement | Mandatory? |
| --- | --- | --- |
| **Java JDK** | `17` (`pom.xml` `<java.version>17</java.version>`) | Yes |
| **Maven Wrapper** | Bundled (`backend/mvnw` & `backend/mvnw.cmd`) | Yes (use wrapper rather than system `mvn`) |
| **Node.js & npm** | Node `22.x` (matches CI & `frontend/Dockerfile`) | Yes |
| **PostgreSQL** | `17` (local or Docker `postgres:17-alpine`, or Neon) | Yes |
| **Docker & Compose** | Docker Engine + Compose v2 | Optional (recommended for local DB / container build) |
| **Google Cloud OAuth Client ID** | Web Client ID (`*.apps.googleusercontent.com`) | Optional (enables `Continue with Google`) |
| **Gemini API Key** | Google AI Studio key | Optional (fallback engine runs when blank) |
| **Grafana k6** | k6 CLI | Optional (for `load-tests/k6-websocket.js`) |

---

## Environment Variables & Configuration

Templates are committed at [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example). **Never commit real `.env` files, passwords, JWT secrets, or API keys.**

### Backend Variables (`application.yaml` / `application-prod.yaml`)

| Variable | Purpose | Required in `prod`? |
| --- | --- | --- |
| `PORT` | HTTP server port (defaults to `8085`; Render injects dynamically) | Optional |
| `SPRING_PROFILES_ACTIVE` | `dev`, `test`, or `prod` (defaults to `dev`) | Yes (`prod`) |
| `DB_URL` | JDBC URL (`jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require`) | Yes |
| `DB_USERNAME` | PostgreSQL username | Yes |
| `DB_PASSWORD` | PostgreSQL password | Yes |
| `DB_POOL_MAX` / `DB_POOL_MIN_IDLE` | HikariCP pool bounds (default `10`/`2` in prod) | Optional |
| `JWT_SECRET` | 32-byte random Base64 HS256 signing secret (**no default in `prod`**) | Yes |
| `JWT_EXPIRATION_MS` | JWT TTL in ms (default `86400000` = 24h) | Optional |
| `CORS_ALLOWED_ORIGINS` | Comma-separated exact origins, e.g. `https://your-app.vercel.app` (never `*`) | Yes |
| `GOOGLE_CLIENT_ID` | Public Google Web OAuth Client ID for ID-token `aud` verification | Optional |
| `ADMIN_BOOTSTRAP_ENABLED` | Set `true` only on first boot to create the single `ADMIN`, then set `false` | Optional |
| `ADMIN_EMAIL` | Designated single `ADMIN` email address | When bootstrap enabled |
| `ADMIN_INITIAL_PASSWORD` | Initial password (min 12 chars); rotate on first login & remove env var | When bootstrap enabled |
| `ADMIN_NAME` | Admin display name (default `Krikbuzz Admin`) | Optional |
| `LIVE_DEMO_BOOTSTRAP_ENABLED` | Creates clean simulated `demo` match (default `true`) | Optional |
| `SEED_SAMPLE_DATA` | `dev`-only flag (`false` in prod; seeds sample fans/matches when `true` in `dev`) | Optional |
| `SIMULATOR_AUTO_START` | Auto-start `demo` ball simulator (default `true`) | Optional |
| `SIMULATOR_INTERVAL_MS` | Delay between deliveries in ms (default `3000`) | Optional |
| `SIMULATOR_DEMO_SLUG` | Match slug for always-live simulator (default `demo`) | Optional |
| `GEMINI_API_KEY` | Google Gemini API key (blank uses deterministic fallback) | Optional |
| `GEMINI_MODEL` | Gemini model ID (default `gemini-2.0-flash`) | Optional |
| `AI_TIMEOUT_MS` | LLM HTTP timeout in ms (default `4500`) | Optional |
| `AI_MODERATION_FAIL_CLOSED` | Reject chat with `503` if LLM moderation errors (default `true`) | Optional |
| `CHAT_MAX_MESSAGES` / `CHAT_WINDOW_SECONDS` | Chat rate limit (default `5` msgs / `10` s) | Optional |
| `REDIS_ENABLED` | Placeholder flag (default `false`; Redis pub/sub not yet wired in Java) | Optional |

### Frontend Variables (`frontend/.env.example`)

| Variable | Purpose | Required in `prod`? |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend HTTPS origin without trailing slash (blank locally to use Vite proxy) | Yes |
| `VITE_WS_URL` | Backend WSS endpoint ending in `/ws`, e.g. `wss://<host>/ws` (blank locally) | Yes |
| `VITE_GOOGLE_CLIENT_ID` | Public Google Web OAuth Client ID (**never put any secret in `VITE_*`**) | Optional |

---

## Local Installation & Setup

Commands below use **Windows PowerShell**.

### 1. Clone the repository
```powershell
git clone https://github.com/Amrit114/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Start PostgreSQL
```powershell
docker compose -f infrastructure/docker-compose.yml up -d postgres
```
> **Note:** Both `backend/docker-compose.yml` and `infrastructure/docker-compose.yml` define `container_name: krikbuzz-postgres`. If you previously started Postgres from `backend/docker-compose.yml`, remove it first (`docker rm -f krikbuzz-postgres`) or reuse the running container directly.

### 3. Run the Spring Boot backend (`dev` profile)
By default `application.yaml` activates `dev`, connects to `jdbc:postgresql://localhost:5432/krikbuzz`, runs Flyway migrations `V1`–`V5` automatically, and initializes the live simulated `demo` match:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
Optional: to provision your single local `ADMIN` account on first boot, set these in your shell before running:
```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "true"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_INITIAL_PASSWORD = "ReplaceWithStrongPassword123!"
.\mvnw.cmd spring-boot:run
```
Verify backend health: `http://localhost:8085/api/health` → `{"status":"ok"}`.

### 4. Install frontend dependencies & start Vite
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. `vite.config.js` proxies `/api` and `/ws` directly to `http://localhost:8085`.

---

## Docker Setup

- [`backend/Dockerfile`](backend/Dockerfile): Multi-stage build using `eclipse-temurin:17-jdk` → `eclipse-temurin:17-jre`, packages the Spring Boot JAR via `./mvnw`, and binds dynamically to `--server.port=${PORT:-8085}`.
- [`frontend/Dockerfile`](frontend/Dockerfile): Multi-stage build using `node:22-alpine` → `nginx:1.27-alpine`, serving `dist/` with SPA fallback and `/api` + `/ws` reverse proxying via [`frontend/nginx.conf`](frontend/nginx.conf).
- [`infrastructure/docker-compose.yml`](infrastructure/docker-compose.yml): Runs `postgres`, `redis`, `backend` (`8085`), and `frontend` (`80`).

```powershell
# Start full local containerized stack
docker compose -f infrastructure/docker-compose.yml up -d --build

# Inspect backend logs
docker logs -f krikbuzz-backend

# Stop containers (preserve database volume)
docker compose -f infrastructure/docker-compose.yml down
```

---

## Deployment Guide (Neon, Render, Vercel)

> **Status note:** Configuration files are prepared and verified locally, but live cloud deployment has **not** yet been executed or verified in this environment.

1. **Push to GitHub:** Verify `git status` shows no `.env` files, then push to `https://github.com/Amrit114/Krikbuzz-Live.git`.
2. **Create Neon PostgreSQL 17 database** (`https://neon.tech/`):
   - Toggle **Connection pooling OFF** to copy the **Direct** host (safer for startup Flyway DDL migrations `V1`–`V5` and `uq_single_admin_role`).
   - Convert Neon's `postgresql://...` URI into Spring Boot JDBC format:
     - `DB_URL`: `jdbc:postgresql://<DIRECT_HOST>:5432/<DB_NAME>?sslmode=require`
     - `DB_USERNAME`: `<NEON_USER>`
     - `DB_PASSWORD`: `<NEON_PASSWORD>`
   - Strip `&channel_binding=require` if present (it is a `libpq`/`psql` flag, not standard JDBC).
3. **Generate strong secrets locally** (PowerShell):
   ```powershell
   # JWT_SECRET (32 random bytes, Base64)
   $b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   # ADMIN_INITIAL_PASSWORD (24 random bytes -> 32 chars)
   $p = New-Object byte[] 24; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($p); [Convert]::ToBase64String($p) -replace '\+','A' -replace '/','b' -replace '=','!'
   ```
4. **Deploy backend on Render** (`https://render.com/`):
   - New Web Service → GitHub repo → **Root Directory:** `backend`, **Runtime:** `Docker`, **Health Check Path:** `/api/health`.
   - Choose an always-on plan (e.g. **Starter**) so the `demo` simulator and WebSockets stay active continuously (the Free tier sleeps after 15 minutes idle; if testing on Free/512 MB RAM, add `JAVA_TOOL_OPTIONS=-Xmx300m -XX:+UseSerialGC`).
   - Keep **1 instance** until Redis pub/sub is wired.
   - Set all required `prod` env vars listed in [Environment Variables & Configuration](#environment-variables--configuration).
5. **Deploy frontend on Vercel** (`https://vercel.com/`):
   - Import GitHub repo → **Root Directory:** `frontend`, **Framework Preset:** `Vite`, **Build Command:** `npm run build`, **Output Directory:** `dist`.
   - SPA routing is handled by [`frontend/vercel.json`](frontend/vercel.json).
   - Set `VITE_API_BASE_URL` (`https://<render-service>.onrender.com`), `VITE_WS_URL` (`wss://<render-service>.onrender.com/ws`), and optional `VITE_GOOGLE_CLIENT_ID`.
6. **Connect CORS & Google OAuth:**
   - Update Render `CORS_ALLOWED_ORIGINS` to your exact Vercel URL (no trailing slash, never `*`).
   - In Google Cloud Console → **Credentials → OAuth 2.0 Web Client ID**, add `http://localhost:5173` and `https://<your-app>.vercel.app` under **Authorized JavaScript origins**. No client secret is needed for JWKS ID-token verification.
7. **First-login admin lockdown:** Sign in once on `/login` with `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD`, immediately rotate your password on `/profile?forcePasswordChange=1`, then set `ADMIN_BOOTSTRAP_ENABLED=false` and delete `ADMIN_INITIAL_PASSWORD` in Render.

---

## Authentication & Security

- **Password Hashing:** `BCryptPasswordEncoder` for all `LOCAL` accounts; random unusable BCrypt-hashed bytes for `GOOGLE` accounts.
- **JWT Security:** HS256 signed JWTs via Spring Security OAuth2 Resource Server (`JWT_SECRET` required with **no fallback default** in `application-prod.yaml`).
- **Role-Based Access Control:** Enforced on the backend in [`SecurityConfig.java`](backend/src/main/java/com/krikbuzz/backend/config/SecurityConfig.java). Public signup and Google Sign-In always assign `Role.FAN`. `GET /api/matches/*/predictions/me` is protected *before* public `/api/matches/**` read rules.
- **Single-Admin Guarantee:** Enforced at both app level (`AdminBootstrapRunner` skips if an `ADMIN` exists) and database level (`uq_single_admin_role` partial unique index in `V5`).
- **Google Sign-In Safety:** `GoogleTokenVerifierService` validates RS256 signature via Google's public JWKS, `iss`, `aud` (`GOOGLE_CLIENT_ID`), `exp`, and `email_verified=true`. Existing `LOCAL` email collisions return HTTP `409` instead of silently linking accounts.
- **HTTP Security Headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Chat Protection:** Per-user sliding-window rate limit (`5 / 10s`), deterministic + optional LLM moderation, and fail-closed `503` behavior when moderation is unavailable.
- **Known Tradeoffs:**
  - The SPA stores JWTs in `localStorage` to support cross-origin Vercel → Render requests without third-party cookie issues.
  - `mustChangePassword` triggers a frontend redirect and warning banner on login; operators should immediately rotate the bootstrap password and disable `ADMIN_BOOTSTRAP_ENABLED`.
  - Keep `CORS_ALLOWED_ORIGINS` strictly set to exact origins because `allowCredentials(true)` is enabled.

---

## Testing

### Verified Local Test Results (2026-12-27)

Run backend unit tests (uses Maven Wrapper; `-o "-Daether.syncContext.named.factory=noop"` is only needed in offline/sandboxed Windows environments):
```powershell
cd backend
.\mvnw.cmd test -Dtest=ScoringServiceTest,PredictionServiceTest,ChatRateLimiterAndModerationTest,QuestionClassifierTest,AnalyticsServiceTest,AiGroundingAndCommentaryTest,BallControllerContractTest,ArenaServiceTest,GoogleAuthAndPasswordTest
```

Latest verified run: **`Tests run: 18, Failures: 0, Errors: 0, Skipped: 0` — `BUILD SUCCESS` (15.353 s)**.

| Test Class | Tests | Focus |
| --- | :---: | --- |
| `ScoringServiceTest` | 3 | Overs notation from legal balls, run rate formula, ball symbols |
| `PredictionServiceTest` | 2 | `10 / 3 / 0` bucket scoring logic |
| `ChatRateLimiterAndModerationTest` | 2 | `5 / 10s` per-user limit & moderation rejection |
| `QuestionClassifierTest` | 1 | Intent mapping & out-of-scope detection |
| `AiGroundingAndCommentaryTest` | 2 | Refuses out-of-scope without calling LLM; delivery-grounded fallback commentary |
| `AnalyticsServiceTest` | 1 | Team comparison strictly from stored completed matches |
| `BallControllerContractTest` | 1 | `{ matchId, since, count, balls }` REST envelope |
| `ArenaServiceTest` | 2 | Next-ball classification & weighted entertainment scoring |
| `GoogleAuthAndPasswordTest` | 4 | Missing client ID (`503`), blank (`400`), bad sig (`401`), `iss`/`aud`/`email_verified`, `409` `LOCAL` collision, `FAN` enforcement, `changePassword` rotation |

Frontend production build check:
```powershell
cd frontend
npm run build
```
Latest verified build: **`2167 modules transformed`, `0` errors, `0` chunk-size warnings (`14.85s`)** (`dist/assets/index-*.js` ~`368 kB` / `119 kB` gzip).

### Tests Not Yet Executed / To Be Added
- `BackendApplicationTests` (Spring context + Flyway `V1`–`V5` against live PostgreSQL).
- End-to-end WebSocket replay-to-live handoff integration tests and Testcontainers DB tests.
- Frontend unit/component tests (Vitest / React Testing Library) and Playwright E2E checks.
- Live Grafana k6 50-VU load test:
  ```powershell
  k6 run -e WS_URL=ws://localhost:8085/ws?matchId=demo^&since=0 load-tests/k6-websocket.js
  ```

---

## Performance & Reliability

Verified mechanisms present in the codebase:
- **Database Integrity & Constraints:** Unique indexes on `(match_id, sequence_no)`, `(innings_id, over_number, delivery_in_over)`, `(user_id, match_id, innings_number, over_number)`, `ball_id` (commentaries), `google_subject`, and partial unique index `uq_single_admin_role`.
- **Connection Pooling:** HikariCP configured in `application.yaml` and `application-prod.yaml` (`DB_POOL_MAX`, `DB_POOL_MIN_IDLE`, `max-lifetime: 300000`).
- **Non-Blocking AI:** Commentary generation runs asynchronously on a dedicated executor (`AsyncConfig.java`) so LLM latency never delays delivery broadcasts.
- **Reliable WebSocket Recovery:** Transactional outbox + replay-to-live buffering boundary + bounded client-side sequence deduplication + exponential backoff auto-reconnect.
- **Frontend Bundle Splitting:** All 14 route pages are lazy-loaded with `React.lazy` + `Suspense`, isolating the Recharts chunk (`AiInlineChart`) from the initial entry bundle.
- **Offline Tolerance:** Service Worker caching + IndexedDB score snapshot cache for offline reads.

*(No fabricated latency or throughput claims are listed; run `load-tests/k6-websocket.js` against your deployed environment to measure actual numbers.)*

---

## Troubleshooting

| Issue | Likely Cause & Fix |
| --- | --- |
| `mvn` fails with `ClassNotFoundException` | Use the bundled Maven Wrapper (`.\mvnw.cmd` on Windows, `./mvnw` on Linux/macOS). |
| Docker Compose error: container `/krikbuzz-postgres` already in use | Both `backend/docker-compose.yml` and `infrastructure/docker-compose.yml` reuse that container name. Run `docker rm -f krikbuzz-postgres` before switching files. |
| Startup fails: `Could not resolve placeholder 'DB_URL'` or `'JWT_SECRET'` | `application-prod.yaml` intentionally defines no defaults; supply all required variables in Render/shell. |
| `Driver claims to not accept jdbcUrl, postgresql://...` | Replace `postgresql://` with `jdbc:postgresql://`, use `?sslmode=require`, and remove `&channel_binding=require`. |
| Flyway or DDL issues with Neon | Use Neon's **Direct** hostname (without `-pooler`) for startup DDL migrations. |
| Browser CORS error calling backend | Match `CORS_ALLOWED_ORIGINS` strictly to the frontend origin (no trailing `/`, never `*`). |
| WebSocket stuck on `reconnecting` | Ensure `VITE_WS_URL` uses `wss://` on HTTPS pages, ends in `/ws`, and the backend service is awake. |
| Google button missing on `/login` | `VITE_GOOGLE_CLIENT_ID` must be set at **build** time in Vercel; redeploy after adding it. |
| Google login returns `401` / `409` | `401`: verify Render `GOOGLE_CLIENT_ID` matches Vercel `VITE_GOOGLE_CLIENT_ID`. `409`: that email already belongs to a `LOCAL` password account. |

---

## Roadmap

- **Completed (code & unit tests verified):** M1–M6 modules, always-live `demo` simulator, synchronized WebSocket replay-to-live handoff, AI Review Studio with inline Recharts charts & Viewpoint Predictions, Team/Player Analytics, Cricket Arena games, 4 themes + cricket SVG animations, PWA offline shell, Google OAuth 2.0 ID-token verification, single-`ADMIN` bootstrap & password rotation.
- **In Progress / Pending Verification:** Full live deployment & E2E testing on Neon + Render + Vercel, live Google OAuth JWKS verification, live Gemini commentary/moderation testing, 50-VU k6 benchmark execution, browser QA across mobile & all 4 themes.
- **Planned Improvements:** Wire Redis Pub/Sub & distributed simulator lock for multi-instance horizontal scaling, add frontend unit tests (Vitest) and backend Testcontainers integration tests, add WebSocket push updates for Hand Cricket rooms, and add a repository `LICENSE` file.

---

## Contributing

1. Fork the repository on GitHub.
2. Create a feature branch: `git checkout -b feature/short-description`.
3. Keep changes focused and never commit `.env` files, secrets, or generated `dist/` / `target/` outputs.
4. Run backend unit tests and `npm run build` in `frontend/`.
5. Open a pull request describing the change, motivation, and how you tested it.

---

## License & Acknowledgements

- **License:** No `LICENSE` file is currently present in this repository (and `<licenses>` in `backend/pom.xml` is empty). All rights remain with the repository owner until an explicit license is added—please contact the owner or add a license before accepting external redistribution.
- **Acknowledgements:** Built with Spring Boot, React, Vite, Tailwind CSS, Recharts, Lucide React, Zustand, Flyway, PostgreSQL, Grafana k6, and optional Google Gemini & Google Identity Services.

---

## Author & Repository

- **GitHub:** https://github.com/Amrit114/Krikbuzz-Live
- **Maintainer:** `Amrit114` (derived from repository remote URL; no additional contact info is stored in the repository).
