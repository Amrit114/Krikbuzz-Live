# Krikbuzz Live — API Documentation

All `{matchKey}` path params accept either a slug (e.g., `demo`, `ind-aus-t20-classic`) or numeric ID.

## Evaluation Contract Endpoints

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ "status": "ok" }` |
| `POST` | `/api/auth/signup` | Public | Registers `FAN`, returns JWT + user summary |
| `POST` | `/api/auth/register` | Public | Existing alias returning registration confirmation |
| `POST` | `/api/auth/login` | Public | Authenticates LOCAL account & returns JWT + user summary |
| `POST` | `/api/auth/google` | Public | Verifies Google OIDC ID token (RS256, iss/aud/exp/`email_verified=true`); never grants `ADMIN`; returns `409` on `LOCAL` email collision |
| `POST` | `/api/auth/change-password` | FAN/ADMIN | Verifies current password, updates BCrypt hash, clears `mustChangePassword`, returns refreshed JWT |
| `GET` | `/api/matches` | Public | Optional `?status=LIVE|SCHEDULED|COMPLETED` |
| `GET` | `/api/matches/{matchKey}` | Public | Match metadata |
| `GET` | `/api/matches/{matchKey}/scorecard` | Public | Full batting/bowling/phase/win-prob scorecard |
| `GET` | `/api/matches/{matchKey}/balls?since=10` | Public | Returns `{ matchId, since, count, balls: [...] }` envelope |
| `WS` | `/ws?matchId=demo&since=10` | Public | Synchronized replay-to-live stream |
| `POST` | `/api/matches/{matchKey}/predictions` | FAN/ADMIN | `{ bucket: "0-5"|"6-10"|"11+", innings?, over? }` |
| `GET` | `/api/matches/{matchKey}/leaderboard` | Public | Ranked fan scores (`10 / 3 / 0`) |
| `POST` | `/api/matches/{matchKey}/chat` | FAN/ADMIN | 5/10s limit (`429`); moderation (`422` / fail-closed `503`) |
| `GET` | `/api/matches/{matchKey}/chat` | Public | Recent approved chat history |
| `POST` | `/api/matches/{matchKey}/ask` | FAN/ADMIN | Grounded match Q&A (refuses out-of-scope stats) |
| `POST` | `/api/matches/{matchKey}/simulate` | ADMIN | Starts/ticks single simulator coordinator |
| `POST` | `/api/matches/{matchKey}/simulate/stop` | ADMIN | Pauses simulator ticks |

## AI Cricket Review, Match History & Viewpoint Endpoints

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/history/matches` | Public | Completed match archive cards |
| `GET` | `/api/history/matches/{matchKey}/review` | Public | Full review + H2H + over/phase chart payloads |
| `GET` | `/api/history/head-to-head?team1=IND&team2=AUS` | Public | Real SQL head-to-head summary |
| `POST` | `/api/ai-review/conversations` | FAN/ADMIN | Creates persisted review chat thread |
| `GET` | `/api/ai-review/conversations` | FAN/ADMIN | Lists user's stored review chats |
| `GET` | `/api/ai-review/conversations/{id}/messages` | FAN/ADMIN | Full message history with inline chart payloads |
| `POST` | `/api/ai-review/conversations/{id}/messages` | FAN/ADMIN | Appends user question & grounded AI chart reply |
| `PATCH` | `/api/ai-review/conversations/{id}` | FAN/ADMIN | Renames conversation (owner-only, `403` otherwise) |
| `DELETE` | `/api/ai-review/conversations/{id}` | FAN/ADMIN | Deletes conversation (owner-only, `403` otherwise) |
| `GET` | `/api/analytics/compare/teams?team1=IND&team2=AUS` | Public | Verified SQL team comparison |
| `GET` | `/api/analytics/compare/players?playerIds=1,2` | Public | Verified SQL player comparison |
| `POST` | `/api/matches/{matchKey}/simulate/reset` | ADMIN | Archives demo match & restarts clean live demo (audited) |
| `POST` | `/api/admin/history/import` | ADMIN | Imports verified historical match (`VERIFIED_IMPORT`, audited) |
| `GET` | `/api/admin/audit-logs` | ADMIN | Returns recent administrative audit logs |
| `POST` | `/api/ai-review/viewpoints` | FAN/ADMIN | Saves viewpoint prediction + historical alignment score |
| `GET` | `/api/ai-review/viewpoints/me` | FAN/ADMIN | User's viewpoint history & outcomes |
| `GET` | `/api/ai-review/viewpoints/match/{matchKey}` | Public | Community viewpoint consensus |

## Krikbuzz Cricket Arena Endpoints

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/arena/hand-cricket/rooms` | FAN/ADMIN | Create Hand Cricket room (public or private) |
| `POST` | `/api/arena/hand-cricket/quick-match` | FAN/ADMIN | Join open room or create new public match |
| `GET` | `/api/arena/hand-cricket/rooms` | FAN/ADMIN | List open waiting rooms |
| `GET` | `/api/arena/hand-cricket/rooms/{code}` | FAN/ADMIN | Room snapshot (opponent pick masked until turn resolves) |
| `POST` | `/api/arena/hand-cricket/rooms/{code}/join` | FAN/ADMIN | Join room by code |
| `POST` | `/api/arena/hand-cricket/rooms/{code}/toss` | FAN/ADMIN | Choose `BAT` or `BOWL` |
| `POST` | `/api/arena/hand-cricket/rooms/{code}/play` | FAN/ADMIN | Submit 1–6 choice (server resolves turn atomically) |
| `POST` | `/api/arena/hand-cricket/rooms/{code}/rematch` | FAN/ADMIN | Start fresh rematch room |
| `POST` | `/api/arena/quiz/start` | FAN/ADMIN | Start verified cricket rules quiz match |
| `POST` | `/api/arena/quiz/{matchId}/answer` | FAN/ADMIN | Submit quiz answer & receive verified scoring |
| `POST` | `/api/arena/next-ball/predict` | FAN/ADMIN | Submit next-ball entertainment prediction |
| `GET` | `/api/arena/next-ball/me` | FAN/ADMIN | User's recent next-ball predictions |
| `GET` | `/api/arena/challenge/question` | FAN/ADMIN | Fetch random verified cricket challenge question |
| `POST` | `/api/arena/challenge/check` | FAN/ADMIN | Validate challenge answer server-side |
| `GET` | `/api/arena/leaderboard` | Public | Arena entertainment leaderboard |
| `GET` | `/api/arena/history` | FAN/ADMIN | Current user's Hand Cricket & quiz match history |

## Additional Endpoints

- `GET /api/matches/{matchKey}/commentary`
- `GET /api/matches/{matchKey}/summaries`
- `GET /api/matches/{matchKey}/predictions/state`
- `GET /api/matches/{matchKey}/predictions/me`
- `GET /api/users/me`, `GET /api/users/me/predictions`, `GET /api/users/me/leaderboard-position`, `GET /api/users/me/achievements`
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/moderation` (ADMIN only)
