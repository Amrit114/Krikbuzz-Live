# Krikbuzz Live — Monorepo Deployment Guide

Use a **single GitHub monorepo** with independently deployed services:

| Component | Recommended Host | Root Directory |
| --- | --- | --- |
| React PWA Frontend | Vercel | `frontend` |
| Spring Boot Backend + Simulator + WS | Railway (always-on) | `backend` |
| PostgreSQL | Neon | Managed DB |
| Redis (optional scale-out) | Upstash Redis | Managed Redis |

## Steps

1. **Push monorepo to GitHub** (`main` branch triggers `.github/workflows/ci.yml`).
2. **Create Neon PostgreSQL** database and copy JDBC URL, username, and password.
3. **Deploy Backend on Railway**:
   - Root directory: `/backend` (uses `backend/Dockerfile` multi-stage build).
   - Health check path: `/api/health`.
   - Set environment variables from `backend/.env.example` (never commit secrets).
   - Use an always-on instance so the `demo` simulator never sleeps.
   - Start with 1 replica; when scaling to 2+, enable Redis Pub/Sub and a single simulator coordinator lock.
4. **Deploy Frontend on Vercel**:
   - Root directory: `frontend`, Framework: `Vite`, Build: `npm run build`, Output: `dist`.
   - Set `VITE_API_BASE_URL=https://<your-railway-domain>` and `VITE_WS_URL=wss://<your-railway-domain>/ws`.
5. **Update Backend CORS**: set `CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>`.
6. **Verify production**: check `/api/health`, signup/login, live `demo` WebSocket stream, reconnect replay (`?since=`), predictions, chat 429/422, AI Review Studio, and run `k6 run load-tests/k6-websocket.js`.
