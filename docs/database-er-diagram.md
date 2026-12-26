# Krikbuzz Live — Database ER Diagram

Managed with Flyway (`V1__create_core_schema.sql` and `V2__krikbuzz_live_platform.sql`).

```mermaid
erDiagram
  users ||--o{ predictions : submits
  users ||--o{ chat_messages : posts
  users ||--o{ ai_review_conversations : owns
  users ||--o{ viewpoint_predictions : records
  users ||--o{ user_achievements : unlocks

  teams ||--o{ players : employs
  teams ||--o{ cricket_matches : plays

  cricket_matches ||--o{ match_innings : contains
  cricket_matches ||--o{ ball_events : tracks
  cricket_matches ||--o{ outbox_events : emits
  cricket_matches ||--o{ over_prediction_locks : locks
  cricket_matches ||--o{ predictions : receives
  cricket_matches ||--o{ chat_messages : hosts
  cricket_matches ||--o{ match_summaries : summarizes
  cricket_matches ||--o{ ai_review_conversations : grounds
  cricket_matches ||--o{ viewpoint_predictions : targets

  ball_events ||--|| commentaries : explains
  ai_review_conversations ||--o{ ai_review_messages : stores
```

## Key Uniqueness & Consistency Constraints

| Table | Constraint | Purpose |
| --- | --- | --- |
| `users` | `UNIQUE (email)` | One account per email |
| `cricket_matches` | `UNIQUE (slug)` | Supports `/api/matches/demo` and friendly slugs |
| `ball_events` | `UNIQUE (match_id, sequence_no)` | Strict monotonic replay ordering |
| `ball_events` | `UNIQUE (innings_id, over_number, delivery_in_over)` | Prevents duplicate deliveries |
| `over_prediction_locks` | `UNIQUE (match_id, innings_number, over_number)` | Atomic locking state authority |
| `predictions` | `UNIQUE (user_id, match_id, innings_number, over_number)` | One prediction per user per over |
| `commentaries` | `UNIQUE (ball_id)` | Idempotent async AI commentary |
| `match_summaries` | `UNIQUE (match_id, innings_number, summary_type)` | One summary per innings / match review |
| `user_achievements` | `UNIQUE (user_id, code)` | Deduplicated fan badges |
