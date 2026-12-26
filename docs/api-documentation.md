# Krikbuzz Live — API Documentation

All `{matchKey}` path params accept either a slug (e.g., `demo`, `ind-aus-t20-classic`) or numeric ID.

## Evaluation Contract Endpoints

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ "status": "ok" }` |
| `POST` | `/api/auth/signup` | Public | Registers `FAN`, returns JWT + user summary |
| `POST` | `/api/auth/register` | Public | Existing alias returning registration confirmation |
| `POST` | `/api/auth/login` | Public | Authenticates & returns JWT + user summary |
| `GET` | `/api/matches` | Public | Optional `?status=LIVE|SCHEDULED|COMPLETED` |
| `GET` | `/api/matches/{matchKey}` | Public | Match metadata |
| `GET` | `/api/matches/{matchKey}/scorecard` | Public | Full batting/bowling/phase/win-prob scorecard |
| `GET` | `/api/matches/{matchKey}/balls?since=10` | Public | Historical & missed-ball replay |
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
| `POST` | `/api/ai-review/viewpoints` | FAN/ADMIN | Saves viewpoint prediction + historical alignment score |
| `GET` | `/api/ai-review/viewpoints/me` | FAN/ADMIN | User's viewpoint history & outcomes |
| `GET` | `/api/ai-review/viewpoints/match/{matchKey}` | Public | Community viewpoint consensus |

## Additional Endpoints

- `GET /api/matches/{matchKey}/commentary`
- `GET /api/matches/{matchKey}/summaries`
- `GET /api/matches/{matchKey}/predictions/state`
- `GET /api/matches/{matchKey}/predictions/me`
- `GET /api/users/me`, `GET /api/users/me/predictions`, `GET /api/users/me/leaderboard-position`, `GET /api/users/me/achievements`
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/moderation` (ADMIN only)
