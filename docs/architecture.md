# Krikbuzz Live — System Architecture

## Architectural Principle

> **PostgreSQL** is the source of truth, **Spring Boot** is the authoritative scoring & business logic engine, **WebSocket** (backed by a transactional outbox and synchronized replay handoff) delivers real-time events, and **AI** enriches commentary, Q&A, and historical reviews without ever blocking live delivery or inventing match statistics.

## High-Level Flow

```mermaid
flowchart LR
  Fans["Fans (React PWA + IndexedDB + Voice)"]
  API["Spring Boot Modular Monolith"]
  SIM["Ball Simulator (3s single coordinator)"]
  WS["WebSocket Hub (/ws?matchId=demo&since=N)"]
  OUT["Transactional Outbox"]
  PG["PostgreSQL (Flyway V1 + V2)"]
  AI["Async AI Executor (Gemini / Grounded Engine)"]
  REDIS["Redis (Optional multi-instance Pub/Sub)"]

  Fans <-->|HTTPS REST + JWT| API
  Fans <-->|WSS Live + Replay| WS
  SIM --> API
  API --> PG
  API --> OUT
  OUT -->|afterCommit| WS
  OUT -.->|optional scale-out| REDIS
  API -.->|async afterCommit| AI
  AI --> PG
  AI --> WS
```

## Synchronized Replay-to-Live Handoff

1. Client connects to `/ws?matchId=demo&since=10`.
2. `MatchWebSocketHub` registers the session in `REPLAYING` mode with its own `ConcurrentLinkedQueue` buffer **before** reading the replay boundary.
3. Server reads `boundarySeq = MAX(sequence_no)` from PostgreSQL.
4. Server queries persisted deliveries where `since < sequence_no <= boundarySeq` in ascending order and sends them.
5. Under the session's `sendLock`, the server drains buffered live events, skips duplicates (`seq <= lastSentSeq`), delivers newer events, flips `replaying = false`, and emits `sync_complete`.
6. Client tracks `lastSeq` and deduplicates incoming `ball` frames by `seq`.

## AI Cricket Review & Viewpoint Prediction Flow

1. User browses stored completed matches (`/api/history/matches`) with real SQL scorecards and head-to-head statistics.
2. User opens a persistent multi-turn thread (`ai_review_conversations` / `ai_review_messages`).
3. Each user turn builds verified match + archive + H2H context, selects the best matching chart dataset (`over_comparison`, `phase_comparison`, `head_to_head`, `batting_impact`), generates grounded analysis, and persists both turns.
4. User logs a viewpoint prediction (`viewpoint_predictions`), immediately scored for historical alignment (0–100) and auto-graded when a live match completes.
