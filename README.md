<p align="center"><img src="docs/assets/banner.svg" alt="Krikbuzz Live banner" width="100%"></p>

# Krikbuzz Live

**A real-time cricket match centre with a ball-by-ball simulator, fan predictions, moderated chat, cricket games and a data-grounded AI analyst.**

Built with Java 17, Spring Boot, React and PostgreSQL.

![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-6DB33F?logo=springboot&logoColor=white) ![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white) ![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200?logo=flyway&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?logo=docker&logoColor=white)

- **Repository:** https://github.com/Amrit114/Krikbuzz-Live
- **Live demo:** Not yet available. Configuration for Vercel, Render and Neon is in the repository, but no deployment has been verified.

---

## 📑 Table of Contents

- [🏏 Overview](#-overview)
- [✅ Implementation Status](#-implementation-status)
- [✨ Features](#-features)
- [📸 Screenshots](#-screenshots)
- [🧰 Technology Stack](#-technology-stack)
- [🧱 Architecture](#-architecture)
- [⚡ Real-Time System](#-real-time-system)
- [🤖 AI Features](#-ai-features)
- [📁 Project Structure](#-project-structure)
- [💾 Database](#-database)
- [🔌 API Reference](#-api-reference)
- [🚀 Getting Started](#-getting-started)
- [🔑 Environment Variables](#-environment-variables)
- [🐳 Docker](#-docker)
- [🌐 Deployment](#-deployment)
- [🔐 Authentication and Security](#-authentication-and-security)
- [🧪 Testing](#-testing)
- [📈 Performance and Reliability](#-performance-and-reliability)
- [🔧 Troubleshooting](#-troubleshooting)
- [📍 Roadmap](#-roadmap)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [👤 Author](#-author)

---

## 🏏 Overview

Krikbuzz Live lets cricket fans follow a match ball by ball and take part while it happens. The score updates without a page refresh. Alongside it, fans can predict the runs in the next over, climb a match leaderboard, chat with other fans, ask questions about the match and play cricket-themed games.

The platform does **not** use a commercial cricket data feed. Live action comes from a server-side simulator that runs a continuous T20-style `demo` match. Completed matches can also be imported by an administrator, and each stored match carries a provenance label.

**Who it is for**

- **Fans** follow the demo match, predict, chat, play and review completed matches.
- **Administrators** control the simulator, manage match data and review moderation and audit logs.
- **Developers and reviewers** can study a worked example of reliable real-time delivery, transactional scoring, server-side authorization and grounded AI.

**How it works at a high level**

![Delivery flow from recording to display](docs/assets/how-it-works.svg)

1. The simulator, or an administrator, records a delivery through the Spring Boot backend.
2. The backend applies cricket scoring rules and persists the result in PostgreSQL.
3. After the database transaction commits, the event is pushed to connected browsers over WebSocket.
4. AI features compute facts from stored data first. Google Gemini, when configured, only phrases the response.

---

## ✅ Implementation Status

> 🔵 means the code builds but browser QA is pending.

| Label | Meaning |
|---|---|
| 🟢 **Unit-tested** | Core logic is covered by local JUnit tests. This does not imply end-to-end verification. |
| 🟡 **Pending verification** | Code exists and builds, but has not been verified with a running database, browser or external credentials. |
| ⚪ **Not wired** | Configuration exists, but application code does not use it. |

| Feature | Status |
|---|---|
| Live Match Centre | 🟡 Pending verification |
| Real-time ball updates | 🟢 Unit-tested (REST envelope); WebSocket replay pending verification |
| Scoreboard and scoring engine | 🟢 Unit-tested |
| Match simulator | 🟡 Pending verification |
| Email/password authentication and roles | 🟢 Unit-tested |
| Google Sign-In | 🟢 Unit-tested; live Google flow pending |
| Over predictions | 🟢 Unit-tested |
| Leaderboard and achievements | 🟡 Pending verification |
| Fan chat and moderation | 🟢 Unit-tested |
| AI commentary | 🟢 Unit-tested (fallback); live Gemini pending |
| Ask the Match | 🟢 Unit-tested (refusal path); live Gemini pending |
| Match history | 🟡 Pending verification |
| AI Analyst and Review Studio | 🟡 Pending verification |
| Team and player analytics | 🟢 Unit-tested (team comparison) |
| Admin dashboard | 🟡 Pending verification |
| Cricket Arena | 🟢 Unit-tested (scoring and classification); live gameplay pending |
| Responsive UI and themes | 🔵 Builds cleanly; browser QA pending |
| PWA, offline cache, voice input | 🔵 Builds cleanly; browser QA pending |
| Redis multi-instance pub/sub | ⚪ **Not wired** |

---

## ✨ Features

### 🔴 Live match experience

#### Live Match Centre
The main screen for following a match. It shows the live scoreboard, batting and bowling cards, recent balls, commentary and over summaries. Tabs give access to Scorecard, Commentary, Predictions, Leaderboard, Fan Chat, Ask the Match and Analysis.

*Components:* `MatchCentre.jsx`, `Scoreboard.jsx`, `MatchController.java`

#### Scoreboard and scoring engine
Keeps the score consistent with cricket rules, independently of UI and AI code.

- Classifies dots, singles, doubles, triples, fours, sixes, wickets, wides, no-balls, byes and leg-byes.
- Counts overs from legal deliveries only.
- Calculates run rate as `(totalRuns × 6) / legalBalls`.
- Produces extras breakdown (`WD`, `NB`, `B`, `LB`), fall of wickets, phase statistics, target and required run rate, and an estimated win probability.

*Components:* `BallService.java`, `ScoringService.java`, `ScorecardDtos.java`

#### Match simulator
Provides live action without an external feed. A single scheduled coordinator produces a delivery for the `demo` match every `SIMULATOR_INTERVAL_MS` (default 3000 ms), using weighted T20 outcomes and handling innings transitions. Administrators can start, stop and reset it.

On a clean production start, `LiveDemoBootstrapRunner` creates the `demo` match with provenance `SIMULATED_DEMO`, without fake users or fake history.

*Components:* `BallSimulatorService.java`, `LiveDemoBootstrapRunner.java`

#### Match history
An archive of completed matches with full scorecards, over summaries and head-to-head lookup. Each match is labelled `SIMULATED_DEMO`, `SEEDED_SYNTHETIC` or `VERIFIED_IMPORT`. A production database has no historical matches until some are imported or completed.

*Components:* `MatchHistoryPage.jsx`, `MatchHistoryTable.jsx`, `AdminController.java`

### 🎯 Fan engagement

#### Over predictions
Before an over starts, a signed-in fan picks `0-5`, `6-10` or `11+` runs. All runs count, including extras. An exact pick earns 10 points, an adjacent pick 3, and any other pick 0.

One prediction per user, innings and over is enforced by a database constraint, with atomic lock rows in `over_prediction_locks`.

*Components:* `PredictionsPage.jsx`, `PredictionController.java`, `PredictionService.java`

#### Leaderboard and achievements
Shows a ranked table for each match, the signed-in user's rank, prediction history and unlocked badges.

*Components:* `LeaderboardPage.jsx`, `LeaderboardService.java`, `AchievementService.java`

#### Fan chat
Match-specific chat, stored in PostgreSQL and broadcast over WebSocket.

| Control | Behaviour |
|---|---|
| Rate limit | 5 messages per 10 seconds per user; excess returns `429` with `Retry-After` |
| Moderation | Deterministic rules plus optional LLM check; rejection returns `422` |
| LLM failure | Returns `503` when `AI_MODERATION_FAIL_CLOSED=true` |

*Components:* `CommunityChatPage.jsx`, `ChatService.java`, `ChatRateLimiter.java`, `ChatModerationService.java`

#### Cricket Arena
A REST-backed games hub for entertainment only, with no betting or wagering.

- **Hand Cricket:** rooms with server-controlled turns. The opponent's pick stays hidden until both players submit.
- **Cricket Quiz Battle:** 15 seeded questions on MCC Laws and cricket rules.
- **Predict the Next Ball** and **Cricket Challenge**.
- **Arena leaderboard and history.**

*Components:* `ArenaPage.jsx`, `ArenaController.java`, `ArenaService.java`

### 🧠 Analysis and AI

#### Ask the Match
A signed-in user asks a question about a match. The backend maps it to a fixed intent, reads the figures from PostgreSQL and `ScoringService`, and answers from those facts. Out-of-scope questions are refused without calling an LLM.

*Components:* `QuestionClassifier.java`, `MatchAssistantService.java`

#### AI commentary
One line of commentary per delivery, generated asynchronously so scoring is never blocked.

*Components:* `CommentaryService.java`, `LlmClientService.java`

#### AI Cricket Analyst and Review Studio
Persisted multi-turn conversations with inline charts. Only the owner can rename or delete a conversation. Users can also record **Viewpoint Predictions**, which are scored against stored match facts.

*Components:* `AiReviewStudio.jsx`, `AiInlineChart.jsx`, `AiController.java`, `AiReviewHistoryService.java`

#### Team and player analytics
SQL-backed comparisons across stored completed matches. Team comparison covers head-to-head wins, win percentage, average score and recent form.

*Components:* `AnalyticsPage.jsx`, `AnalyticsController.java`, `AnalyticsService.java`

### 👥 Accounts and administration

#### Accounts and roles
Users sign up with email and password or continue with Google. There are two roles, `FAN` and `ADMIN`. `LOCAL` users can change their password on the profile page.

*Components:* `AuthController.java`, `AuthService.java`, `GoogleTokenVerifierService.java`, `GoogleSignInButton.jsx`, `ProfilePage.jsx`

#### Admin dashboard
Restricted to `ADMIN`. Start, stop or reset the simulator; create matches and update their status; import verified historical matches; and inspect user counts, moderation logs and audit logs.

*Components:* `AdminDashboard.jsx`, `AdminController.java`, `AuditLogService.java`

### 🎨 Interface

#### Responsive UI and themes
- Four persisted themes: Stadium Dark, Classic Light, Midnight Neon and Royal Cricket.
- Inline theme loader to prevent a flash of unstyled theme.
- Boundary and wicket animations that respect `prefers-reduced-motion`.
- Desktop sidebar, mobile bottom navigation and lazy-loaded routes.

*Components:* `AppShell.jsx`, `ThemeSwitcher.jsx`, `CricketAnimations.jsx`, `preferencesStore.js`

#### PWA, offline cache and voice input
A web app manifest and Service Worker cache static assets and match and history API responses. IndexedDB holds score snapshots. Voice input uses the browser Web Speech API where available.

*Components:* `manifest.webmanifest`, `sw.js`, `offlineCache.js`, `useSpeechInput.js`

---

## 📸 Screenshots

No screenshots are in the repository yet. Capture them at 1440×900 (desktop) and 375×812 (mobile), save them under `docs/screenshots/`, and add image links here.

| Screen | Route to capture | Expected file |
|---|---|---|
| Home dashboard | `/` | `docs/screenshots/home.png` |
| Live Match Centre | `/matches/demo` | `docs/screenshots/match-centre.png` |
| Predictions and leaderboard | `/predictions`, `/leaderboard` | `docs/screenshots/predictions.png` |
| AI Cricket Analyst | `/ai-review` | `docs/screenshots/ai-analyst.png` |
| Cricket Arena | `/arena` | `docs/screenshots/arena.png` |
| Admin dashboard | `/admin` | `docs/screenshots/admin.png` |

---

## 🧰 Technology Stack

| Category | Technology | Role in this project |
|---|---|---|
| Languages | Java 17, JavaScript (JSX), SQL | Backend, frontend and migrations |
| Frontend | React 19.1, Vite 6.x | Single-page application and build |
| | React Router DOM 7.6 | Client-side, lazy-loaded routing |
| | Tailwind CSS 4.1 | Styling and theming |
| | Zustand 5.0 | Auth and preference state |
| | Axios 1.8 | API client with status-code error mapping |
| | Recharts 2.15, Lucide React 0.511 | Charts and icons |
| Backend | Spring Boot 4.2.1, Spring WebMVC | REST API as a modular monolith |
| | Spring Data JPA (Hibernate), HikariCP | Persistence and connection pooling |
| | Spring Validation, Actuator | Input validation, health and metrics |
| | Lombok, Jackson 3 | Boilerplate reduction and JSON |
| Database | PostgreSQL 17, Flyway | Storage and versioned migrations |
| Security | Spring Security, OAuth2 Resource Server | HS256 JWT validation and role checks |
| | BCrypt, Google Identity Services | Password hashing and Google Sign-In |
| Real-time | Spring WebSocket, browser `WebSocket`, transactional outbox | Live match streams |
| AI | Google Gemini REST API via Java `HttpClient` (default `gemini-2.0-flash`) | Optional phrasing and moderation |
| Build | Maven Wrapper, npm | Builds and dependencies |
| Testing | JUnit, Grafana k6 script | Unit tests and WebSocket load testing |
| Infrastructure | Docker, Docker Compose, Nginx 1.27, GitHub Actions | Containers, proxy and CI |
| Deployment targets | Vercel, Render, Neon | Frontend, backend and database (not yet deployed) |

---

## 🧱 Architecture

The system is a React single-page application, a single Spring Boot modular monolith and a PostgreSQL database.

```mermaid
flowchart TD
    User["Fan / Admin browser"] --> FE["React 19 + Vite SPA"]
    FE -->|"HTTPS REST (JWT bearer)"| SEC["Spring Security: JWT, roles, CORS"]
    FE <-->|"WebSocket /ws"| WS["MatchWebSocketHandler and Hub"]
    FE -.->|"Sign-in"| GIS["Google Identity Services"]
    SEC --> CTRL["REST controllers"]
    CTRL --> SVC["Domain services"]
    SIM["BallSimulatorService"] --> SVC
    SVC --> DB[("PostgreSQL 17")]
    SVC -->|"Same transaction"| OUT["outbox_events"]
    OUT -->|"Published after commit"| WS
    SVC --> AI["LlmClientService"]
    AI -.->|"Optional"| GEM["Google Gemini API"]
    SEC -.->|"Public keys for RS256"| JWKS["Google JWKS"]
```

| Layer | Responsibility |
|---|---|
| Frontend | Routing, state, charts, WebSocket client, offline cache |
| Security | JWT validation, `FAN`/`ADMIN` rules, CORS |
| Domain services | Scoring, predictions, chat, arena, analytics, AI |
| Persistence | PostgreSQL through JPA; schema owned by Flyway |

Further reading: [`docs/architecture.md`](docs/architecture.md)

---

## ⚡ Real-Time System

Clients connect to `/ws?matchId=demo&since=N`, where `N` is the last sequence number they have seen. Each match has its own increasing sequence.

```mermaid
sequenceDiagram
    participant S as Simulator or Admin
    participant B as Backend services
    participant D as PostgreSQL
    participant H as WebSocket Hub
    participant C as Browser client

    C->>H: Connect with since=N
    H->>H: Register session as REPLAYING
    H->>D: Read MAX(sequence_no) as boundary
    S->>B: Record delivery
    B->>D: Save ball and outbox event, then commit
    B->>H: Publish (buffered while replaying)
    H->>D: Read events after N up to boundary
    H-->>C: Replay in ascending order
    H-->>C: Drain newer buffered events
    H->>H: Switch session to LIVE
    S->>B: Record next delivery
    B->>D: Commit
    B->>H: Publish
    H-->>C: Live event
    C->>C: Deduplicate by seq, update view
```

**Reliability mechanisms**

- **No gap at handoff:** the session is registered before the boundary is read, so concurrent deliveries are buffered.
- **Transactional outbox:** ball, commentary, chat, prediction and leaderboard events are written with the business data. A 5-second sweeper retries `PENDING` rows.
- **Duplicates:** `MatchSocketClient` keeps a bounded set of seen sequence numbers.
- **Reconnection:** the client reconnects with exponential backoff.
- **REST recovery:** `GET /api/matches/{matchKey}/balls?since=N`.

### WebSocket protocol

Send `ping` to receive `{"type":"pong"}`. Server event types are `ball`, `commentary`, `chat`, `prediction_locked`, `prediction_scored`, `leaderboard_updated`, `sync_complete` and `error`, plus simulator state events.

Example `ball` event:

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

---

## 🤖 AI Features

Facts come from SQL and Java. Gemini is optional and is used for wording and moderation, not as a source of scores or history.

| Capability | Input | Processing | Output | Without `GEMINI_API_KEY` |
|---|---|---|---|---|
| Commentary | One delivery | Asynchronous generation; one row per ball | Commentary line | Deterministic delivery-based phrasing |
| Ask the Match | User question | Intent classification, then stored statistics | Grounded answer or refusal | Deterministic answer |
| Chat moderation | Chat message | Deterministic rules, then optional LLM check | Accept or reject | Deterministic rules |

```mermaid
flowchart LR
    Q["Question"] --> C["QuestionClassifier"]
    C -->|"Out of scope"| R["Refusal (no LLM call)"]
    C -->|"Known intent"| F["Facts from PostgreSQL / ScoringService"]
    F --> K{"Gemini configured?"}
    K -->|"Yes"| G["Gemini phrases the facts"]
    K -->|"No"| T["Deterministic answer"]
```

The repository also includes `MatchSummaryService` and the Review Studio. Their use of Gemini is not specified in the provided documentation.

---

## 📁 Project Structure

Build outputs, `node_modules/` and IDE files are omitted.

```text
Krikbuzz-Live/
├── .github/workflows/ci.yml       # CI: Maven tests and package, Vite build
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── Dockerfile                 # Multi-stage Temurin 17 image
│   ├── docker-compose.yml         # Legacy PostgreSQL-only Compose file
│   ├── mvnw / mvnw.cmd
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/krikbuzz/backend/
│       │   ├── admin/             # Admin API and audit logs
│       │   ├── ai/                # Commentary, assistant, moderation, summaries, review history
│       │   ├── analytics/         # Team and player comparisons
│       │   ├── arena/             # Games
│       │   ├── auth/              # Authentication, JWT, Google verification
│       │   ├── chat/              # Chat and rate limiting
│       │   ├── common/            # Health endpoint and exception handling
│       │   ├── config/            # Security, WebSocket, async, bootstrap runners
│       │   ├── cricket/           # team, player, match, innings, ball
│       │   ├── leaderboard/
│       │   ├── prediction/
│       │   ├── scoring/
│       │   ├── simulator/
│       │   ├── user/              # Users and achievements
│       │   └── websocket/         # Handler, hub, outbox publisher
│       ├── main/resources/
│       │   ├── application.yaml
│       │   ├── application-{dev,test,prod}.yaml
│       │   └── db/migration/      # V1 to V5
│       └── test/java/com/krikbuzz/backend/
├── docs/
│   ├── assets/                    # README banner and flow graphic
│   ├── api-documentation.md
│   ├── architecture.md
│   └── database-er-diagram.md
├── frontend/
│   ├── .env.example
│   ├── Dockerfile                 # Node 22 build, Nginx runtime
│   ├── index.html
│   ├── nginx.conf                 # SPA fallback, /api and /ws proxy
│   ├── package.json
│   ├── vercel.json                # SPA rewrite
│   ├── vite.config.js             # Dev proxy to localhost:8085
│   ├── public/                    # icon.svg, manifest.webmanifest, sw.js
│   └── src/
│       ├── App.jsx                # Routes
│       ├── index.css              # Design tokens and themes
│       ├── components/            # animations, auth, charts, common, features, layout, match, ui
│       ├── hooks/
│       ├── pages/                 # 14 route pages
│       ├── services/api.js
│       ├── store/
│       ├── utils/offlineCache.js
│       └── websocket/matchSocket.js
├── infrastructure/
│   ├── docker-compose.yml         # postgres, redis, backend, frontend
│   ├── nginx/default.conf
│   └── redis/redis.conf
└── load-tests/
    └── k6-websocket.js
```

---

## 💾 Database

PostgreSQL 17 is the sole primary database. Hibernate runs with `ddl-auto=validate`, so all schema changes go through Flyway migrations, applied automatically at backend startup.

| Migration | Contents |
|---|---|
| `V1__create_core_schema.sql` | `users`, `teams`, `players`, `cricket_matches`, `match_innings`, `ball_events` |
| `V2__krikbuzz_live_platform.sql` | Column alignment, match `slug` and `winner_team_id`, outbox, predictions, chat, commentary, summaries, AI review, viewpoints, achievements |
| `V3__audit_and_provenance.sql` | `cricket_matches.provenance`, `audit_logs` |
| `V4__cricket_arena_games.sql` | Hand Cricket, quiz (15 seeded questions) and next-ball tables |
| `V5__google_oauth_and_single_admin.sql` | Google identity columns, `must_change_password`, single-admin index |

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

**Integrity constraints**

| Table | Constraint |
|---|---|
| `ball_events` | `UNIQUE (match_id, sequence_no)` and `UNIQUE (innings_id, over_number, delivery_in_over)` |
| `ball_events` | Composite foreign key `(innings_id, match_id)` to `match_innings(id, match_id)` |
| `predictions` | `UNIQUE (user_id, match_id, innings_number, over_number)` |
| `commentaries` | `UNIQUE (ball_id)` |
| `users` | `UNIQUE (google_subject)`; partial unique index `uq_single_admin_role` |

Further reading: [`docs/database-er-diagram.md`](docs/database-er-diagram.md)

---

## 🔌 API Reference

`{matchKey}` accepts a match slug (for example `demo`) or a numeric ID. In the **Auth** column, *User* means `FAN` or `ADMIN`. Full reference: [`docs/api-documentation.md`](docs/api-documentation.md)

### Health and authentication

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/health` | Returns `{"status":"ok"}` | Public |
| GET | `/api/protected` | Verify JWT authentication | Authenticated |
| POST | `/api/auth/register` | Register a `FAN`; returns confirmation | Public |
| POST | `/api/auth/signup` | Register a `FAN`; returns JWT and user summary | Public |
| POST | `/api/auth/login` | Log in a `LOCAL` user; returns JWT | Public |
| POST | `/api/auth/google` | Verify Google ID token; create or sign in a `FAN` | Public |
| POST | `/api/auth/change-password` | Change a `LOCAL` password | User |

### Current user

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/users/me` | Profile | User |
| GET | `/api/users/me/achievements` | Achievements | User |
| GET | `/api/users/me/predictions` | Prediction history | User |
| GET | `/api/users/me/leaderboard-position?matchId=demo` | Rank | User |

### Matches, innings, balls, teams and players

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/matches` | List; optional `?status=LIVE\|SCHEDULED\|COMPLETED` | Public |
| GET | `/api/matches/{matchKey}` | Match details | Public |
| GET | `/api/matches/{matchKey}/scorecard` | Full scorecard | Public |
| POST | `/api/matches` | Create match | `ADMIN` |
| PUT | `/api/matches/{id}` | Update match | `ADMIN` |
| PATCH | `/api/matches/{id}/status` | Update status | `ADMIN` |
| GET | `/api/matches/{matchId}/innings` | List innings | Public |
| POST | `/api/matches/{matchId}/innings` | Create innings | `ADMIN` |
| GET | `/api/innings/{inningsId}` | Innings details | Public |
| PATCH | `/api/innings/{inningsId}/complete` | Complete innings | `ADMIN` |
| GET | `/api/matches/{matchKey}/balls?since=0` | Balls after a sequence number | Public |
| GET | `/api/innings/{inningsId}/balls` | Balls for an innings | Public |
| POST | `/api/innings/{inningsId}/balls` | Record a delivery | `ADMIN` |
| GET | `/api/teams`, `/api/teams/{id}` | List or get teams | Public |
| POST / PUT | `/api/teams`, `/api/teams/{id}` | Create or update team | `ADMIN` |
| GET | `/api/players`, `/api/players/{id}` | List or get players; optional `?teamId=` | Public |
| POST / PUT | `/api/players`, `/api/players/{id}` | Create or update player | `ADMIN` |

Response for `GET /api/matches/demo/balls?since=10`:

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

### Predictions, leaderboard and chat

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/matches/{matchKey}/predictions` | Submit over prediction | User |
| GET | `/api/matches/{matchKey}/predictions/state` | Lock and countdown state | Public |
| GET | `/api/matches/{matchKey}/predictions/me` | Own predictions | User |
| GET | `/api/matches/{matchKey}/leaderboard` | Match leaderboard | Public |
| POST | `/api/matches/{matchKey}/chat` | Send message | User |
| GET | `/api/matches/{matchKey}/chat` | Recent approved messages | Public |

### AI, history and analytics

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/matches/{matchKey}/ask` | Ask the Match | User |
| GET | `/api/matches/{matchKey}/commentary` | Commentary list | Public |
| GET | `/api/matches/{matchKey}/summaries` | Innings and match summaries | Public |
| GET | `/api/history/matches` | Completed matches | Public |
| GET | `/api/history/matches/{matchKey}/review` | Review with chart data and head-to-head | Public |
| GET | `/api/history/head-to-head?team1=IND&team2=AUS` | Head-to-head statistics | Public |
| GET | `/api/analytics/compare/teams?team1=IND&team2=AUS` | Team comparison | Public |
| GET | `/api/analytics/compare/players?playerIds=1,2` | Player comparison | Public |
| POST / GET | `/api/ai-review/conversations` | Create or list conversations | User |
| GET / POST | `/api/ai-review/conversations/{id}/messages` | Read or send messages | User |
| PATCH / DELETE | `/api/ai-review/conversations/{id}` | Rename or delete (owner only) | User |
| POST | `/api/ai-review/viewpoints` | Save viewpoint prediction | User |
| GET | `/api/ai-review/viewpoints/me` | Own viewpoints | User |
| GET | `/api/ai-review/viewpoints/match/{matchKey}` | Community consensus | Public |

### Cricket Arena

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST / GET | `/api/arena/hand-cricket/rooms` | Create or list open rooms | User |
| POST | `/api/arena/hand-cricket/quick-match` | Join or create a room | User |
| GET | `/api/arena/hand-cricket/rooms/{code}` | Room state | User |
| POST | `/api/arena/hand-cricket/rooms/{code}/join`, `/toss`, `/play`, `/rematch` | Room actions | User |
| POST | `/api/arena/quiz/start` | Start quiz | User |
| POST | `/api/arena/quiz/{id}/answer` | Submit answer | User |
| POST | `/api/arena/next-ball/predict` | Predict next ball | User |
| GET | `/api/arena/next-ball/me` | Own next-ball predictions | User |
| GET | `/api/arena/challenge/question` | Get challenge question | User |
| POST | `/api/arena/challenge/check` | Check answer | User |
| GET | `/api/arena/leaderboard` | Arena leaderboard | Public |
| GET | `/api/arena/history` | Own Arena history | User |

### Simulator and administration

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/matches/{matchKey}/simulate` | Start simulator | `ADMIN` |
| POST | `/api/matches/{matchKey}/stop` | Pause simulator | `ADMIN` |
| POST | `/api/matches/{matchKey}/reset` | Reset simulator | `ADMIN` |
| POST | `/api/admin/history/import` | Import historical match | `ADMIN` |
| GET | `/api/admin/access-check` | Verify admin access | `ADMIN` |
| GET | `/api/admin/dashboard` | Metrics | `ADMIN` |
| GET | `/api/admin/audit-logs` | Audit logs | `ADMIN` |
| GET | `/api/admin/users` | Users | `ADMIN` |
| GET | `/api/admin/moderation` | Moderation logs | `ADMIN` |

Spring Actuator provides `/actuator/health` and `/actuator/metrics`. Their access rules, and any Swagger/OpenAPI setup, are not specified in the provided documentation.

---

## 🚀 Getting Started

### Prerequisites

| Tool | Version | Required |
|---|---|---|
| Java JDK | 17 | Yes |
| Node.js and npm | Node 22.x | Yes |
| PostgreSQL | 17 (local, Docker or Neon) | Yes |
| Docker Engine and Compose v2 | Any recent | Optional, recommended |
| Google OAuth Web Client ID | n/a | Optional, for Google Sign-In |
| Gemini API key | n/a | Optional |
| Grafana k6 | n/a | Optional, for load tests |

Maven is provided through the bundled wrapper. Commands below use Windows PowerShell. On Linux or macOS, use `./mvnw` instead of `.\mvnw.cmd`.

### 1. Clone

```powershell
git clone https://github.com/Amrit114/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Start PostgreSQL

```powershell
docker compose -f infrastructure/docker-compose.yml up -d postgres
```

Both Compose files use the container name `krikbuzz-postgres`. If you previously started the one in `backend/`, reuse that container or remove it with `docker rm -f krikbuzz-postgres`.

### 3. Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The `dev` profile is the default. It connects to `jdbc:postgresql://localhost:5432/krikbuzz`, runs migrations `V1` to `V5` and initialises the `demo` match.

To create the single local admin on first boot, set these before starting:

```powershell
$env:ADMIN_BOOTSTRAP_ENABLED = "true"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_INITIAL_PASSWORD = "YOUR_STRONG_ADMIN_PASSWORD"
.\mvnw.cmd spring-boot:run
```

Verify at `http://localhost:8085/api/health`.

### 4. Start the frontend

In a second terminal, from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/ws` to `http://localhost:8085`, so `VITE_API_BASE_URL` and `VITE_WS_URL` can stay blank locally.

---

## 🔑 Environment Variables

Templates: [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example). Never commit real `.env` files or secrets.

### Backend

*Prod* marks whether the variable is required in production.

| Variable | Purpose | Prod | Example or default |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev`, `test` or `prod` | Yes | `prod` (default `dev`) |
| `PORT` | HTTP port; injected by Render | No | `8085` |
| `DB_URL` | JDBC URL | Yes | `jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require` |
| `DB_USERNAME` | Database user | Yes | `YOUR_DB_USERNAME` |
| `DB_PASSWORD` | Database password | Yes | `YOUR_DB_PASSWORD` |
| `DB_POOL_MAX` | Maximum pool size | No | `10` |
| `DB_POOL_MIN_IDLE` | Minimum idle connections | No | `2` |
| `JWT_SECRET` | Base64 of 32 random bytes for HS256; no prod default | Yes | `YOUR_JWT_SECRET` |
| `JWT_EXPIRATION_MS` | Token lifetime | No | `86400000` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated exact origins | Yes | `https://your-app.vercel.app` |
| `GOOGLE_CLIENT_ID` | Checks ID-token audience | No | `YOUR_ID.apps.googleusercontent.com` |
| `ADMIN_BOOTSTRAP_ENABLED` | Create the admin on first boot only | No | `true`, then `false` |
| `ADMIN_EMAIL` | Admin email | If bootstrapping | `admin@example.com` |
| `ADMIN_INITIAL_PASSWORD` | At least 12 characters | If bootstrapping | `YOUR_STRONG_ADMIN_PASSWORD` |
| `ADMIN_NAME` | Admin display name | No | `Krikbuzz Admin` |
| `LIVE_DEMO_BOOTSTRAP_ENABLED` | Create the `demo` match | No | `true` |
| `SEED_SAMPLE_DATA` | Sample fans and matches in `dev` only | No | `false` in prod |
| `SIMULATOR_AUTO_START` | Start simulator automatically | No | `true` |
| `SIMULATOR_INTERVAL_MS` | Delay between deliveries | No | `3000` |
| `SIMULATOR_DEMO_SLUG` | Simulated match slug | No | `demo` |
| `GEMINI_API_KEY` | Enables Gemini | No | `YOUR_AI_API_KEY` |
| `GEMINI_MODEL` | Model ID | No | `gemini-2.0-flash` |
| `AI_TIMEOUT_MS` | LLM request timeout | No | `4500` |
| `AI_MODERATION_FAIL_CLOSED` | Reject chat if LLM moderation fails | No | `true` |
| `CHAT_MAX_MESSAGES` | Messages per window | No | `5` |
| `CHAT_WINDOW_SECONDS` | Rate-limit window | No | `10` |
| `REDIS_ENABLED` | Placeholder; Redis is not wired | No | `false` |

### Frontend

These are compiled into the public bundle, so never put a secret in a `VITE_*` variable.

| Variable | Purpose | Prod (Vercel) | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Backend origin, no trailing slash | Yes | `https://<service>.onrender.com` |
| `VITE_WS_URL` | WebSocket endpoint | Yes | `wss://<service>.onrender.com/ws` |
| `VITE_GOOGLE_CLIENT_ID` | Enables the Google button | No | `YOUR_ID.apps.googleusercontent.com` |

---

## 🐳 Docker

| File | Description |
|---|---|
| `backend/Dockerfile` | Temurin 17 JDK build, JRE runtime; binds to `${PORT:-8085}` |
| `frontend/Dockerfile` | Node 22 build, Nginx 1.27 runtime with SPA fallback and `/api`, `/ws` proxy |
| `infrastructure/docker-compose.yml` | `postgres`, `redis`, `backend` (8085), `frontend` (80) |

```powershell
docker compose -f infrastructure/docker-compose.yml up -d --build
docker logs -f krikbuzz-backend
docker compose -f infrastructure/docker-compose.yml down
```

The last command preserves the database volume. Redis starts with the stack but the application does not use it.

---

## 🌐 Deployment

> These steps describe the intended setup. The cloud deployment has not yet been executed or verified.

```mermaid
flowchart LR
    B["Browser"] --> V["Vercel: static SPA"]
    B -->|"HTTPS and WSS"| R["Render: Docker, single instance"]
    R -->|"JDBC over SSL"| N["Neon: PostgreSQL 17"]
```

### 1. Prepare the repository
Confirm `git status` shows no `.env` files, then push.

### 2. Database (Neon)
1. Create a PostgreSQL 17 database at https://neon.tech/.
2. Turn connection pooling **off** and copy the direct host, which is safer for startup migrations.
3. Convert the URI to JDBC form: `jdbc:postgresql://<DIRECT_HOST>:5432/<DB_NAME>?sslmode=require`.
4. Supply the user and password separately. Remove `channel_binding=require` if present.

### 3. Generate secrets

```powershell
# JWT_SECRET
$b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)

# ADMIN_INITIAL_PASSWORD
$p = New-Object byte[] 24; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($p); [Convert]::ToBase64String($p) -replace '\+','A' -replace '/','b' -replace '=','!'
```

### 4. Backend (Render)
1. Create a Web Service from the repository at https://render.com/.
2. Set **Root Directory** `backend`, **Runtime** `Docker`, **Health Check Path** `/api/health`.
3. Use an always-on plan such as Starter. Free instances sleep when idle, which stops the simulator and WebSockets. On a 512 MB instance, set `JAVA_TOOL_OPTIONS=-Xmx300m -XX:+UseSerialGC`.
4. Run **one instance** only.
5. Add the required production variables.

### 5. Frontend (Vercel)
1. Import the repository at https://vercel.com/.
2. Set **Root Directory** `frontend`, **Framework** `Vite`, **Build Command** `npm run build`, **Output** `dist`.
3. Add the `VITE_*` variables. Changes require a redeploy.

### 6. Connect CORS and Google Sign-In
1. Set `CORS_ALLOWED_ORIGINS` on Render to the exact Vercel URL.
2. In Google Cloud Console, add `http://localhost:5173` and the Vercel URL as **Authorized JavaScript origins**. No client secret is needed.

### 7. Secure the admin account
Sign in with the bootstrap credentials, change the password at `/profile?forcePasswordChange=1`, set `ADMIN_BOOTSTRAP_ENABLED=false` and delete `ADMIN_INITIAL_PASSWORD`.

### 8. Verify production
- `/api/health` returns `{"status":"ok"}`.
- `/matches/demo` updates without a refresh and recovers after a disconnect.
- Signup and login work, and Google Sign-In works if configured.
- The browser console shows no CORS or WebSocket errors.

---

## 🔐 Authentication and Security

| Area | Implementation |
|---|---|
| Passwords | BCrypt; Google accounts receive a random, unusable hash |
| Tokens | HS256 JWT validated by Spring Security |
| Authorization | Server-side rules in `SecurityConfig`; public signup and Google Sign-In always assign `FAN` |
| Single admin | Enforced by `AdminBootstrapRunner` and a partial unique index |
| Google Sign-In | Verifies RS256 signature, `iss`, `aud`, `exp` and `email_verified` |
| Account linking | An email already registered as `LOCAL` returns `409`; no silent linking |
| Headers | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |
| Chat | Rate limiting and moderation |

**Known trade-offs**

- JWTs are stored in `localStorage` to support cross-origin requests from Vercel to Render. This exposes tokens to any successful cross-site scripting attack.
- `mustChangePassword` is handled by a frontend redirect and banner. Rotate the bootstrap password immediately.
- CORS allows credentials, so keep allowed origins exact.

---

## 🧪 Testing

### Backend

```powershell
cd backend
.\mvnw.cmd test "-Dtest=ScoringServiceTest,PredictionServiceTest,ChatRateLimiterAndModerationTest,QuestionClassifierTest,AnalyticsServiceTest,AiGroundingAndCommentaryTest,BallControllerContractTest,ArenaServiceTest,GoogleAuthAndPasswordTest"
```

Reported local run (2026-12-27): 18 tests, 0 failures, 0 errors, 0 skipped. In offline or sandboxed Windows environments, add `-o "-Daether.syncContext.named.factory=noop"`.

| Test class | Tests | Focus |
|---|:---:|---|
| `ScoringServiceTest` | 3 | Overs, run rate, ball symbols |
| `PredictionServiceTest` | 2 | 10 / 3 / 0 scoring |
| `ChatRateLimiterAndModerationTest` | 2 | Rate limit and rejection |
| `QuestionClassifierTest` | 1 | Intents and out-of-scope detection |
| `AiGroundingAndCommentaryTest` | 2 | Refusal without LLM; fallback commentary |
| `AnalyticsServiceTest` | 1 | Team comparison |
| `BallControllerContractTest` | 1 | Balls response envelope |
| `ArenaServiceTest` | 2 | Next-ball classification and scoring |
| `GoogleAuthAndPasswordTest` | 4 | Token validation, collision, role, password change |

### Frontend

```powershell
cd frontend
npm run build
```

The last reported build completed with no errors or chunk-size warnings. There are no frontend unit tests yet.

### Load test

With the backend running, from the repository root:

```powershell
k6 run -e "WS_URL=ws://localhost:8085/ws?matchId=demo&since=0" load-tests/k6-websocket.js
```

The script runs 50 virtual users and checks latency, sequence gaps and duplicates. It has not been run yet.

### Not yet covered
- `BackendApplicationTests` (Spring context and migrations against PostgreSQL).
- WebSocket replay integration tests and Testcontainers database tests.
- Frontend component tests and browser end-to-end tests.

---

## 📈 Performance and Reliability

- Database constraints protect against duplicate deliveries, predictions and commentary.
- HikariCP connection pooling with configurable bounds.
- Asynchronous commentary keeps LLM latency off the scoring path.
- Outbox, replay, deduplication and backoff support WebSocket recovery.
- Route-level code splitting keeps charts out of the initial bundle.
- Service Worker and IndexedDB support offline reads.

No latency or throughput figures have been measured.

---

## 🔧 Troubleshooting

These are suggested fixes based on the configuration.

| Problem | Fix |
|---|---|
| `mvn` fails with `ClassNotFoundException` | Use the bundled Maven Wrapper |
| Container `/krikbuzz-postgres` already in use | Run `docker rm -f krikbuzz-postgres` before switching Compose files |
| `Could not resolve placeholder 'DB_URL'` or `'JWT_SECRET'` | Set all required production variables |
| `Driver claims to not accept jdbcUrl` | Use the `jdbc:postgresql://` prefix and `sslmode=require` |
| Migration errors on Neon | Use the direct host, without `-pooler` |
| CORS errors | Match the frontend origin exactly: no trailing slash, no `*` |
| WebSocket stuck on `reconnecting` | Use `wss://` on HTTPS, end the URL with `/ws`, confirm the backend is awake |
| Google button missing | Set `VITE_GOOGLE_CLIENT_ID` at build time and redeploy |
| Google login returns `401` | Make `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` match |
| Google login returns `409` | The email already belongs to a password account |
| AI replies use only fallback text | Check `GEMINI_API_KEY`, `GEMINI_MODEL` and `AI_TIMEOUT_MS` |

---

## 📍 Roadmap

**Implemented** (verification varies; see [✅ Implementation Status](#-implementation-status)): core modules, demo simulator, WebSocket replay, Review Studio, analytics, Cricket Arena, themes, offline support, Google Sign-In and admin bootstrap.

**Pending verification:** cloud deployment and end-to-end testing, live Google and Gemini flows, k6 load test, browser QA.

**Planned:**
- Redis pub/sub and a distributed simulator lock for multiple instances.
- Vitest frontend tests and Testcontainers integration tests.
- WebSocket updates for Hand Cricket rooms.
- A `LICENSE` file.

---

## 🤝 Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feature/short-description`.
3. Keep changes focused. Never commit secrets, `.env` files, `dist/` or `target/`.
4. Run the backend tests and `npm run build`.
5. Open a pull request describing the change, its motivation and how you tested it.

---

## 📄 License

This repository has no `LICENSE` file, so no permission to reuse or redistribute the code is granted by default. Contact the repository owner before doing so.

---

## 👤 Author

Maintained by [`Amrit114`](https://github.com/Amrit114).
