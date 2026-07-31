# Rehash

Outdoor-activities platform — Express/Prisma/PostGIS backend + Next.js frontend.

**Live:** [joinoo.ir](https://joinoo.ir) (branded **Joino / جوینو**)

Find outdoor activities near you, create events on a map, join groups and chat in
real time. Features include OTP email signup, JWT auth with refresh-token rotation,
geospatial event search (PostGIS), avatar uploads to S3/MinIO, Socket.IO group chat,
and a Dockerized production deploy behind Caddy with automatic TLS.

## Team

Group project, built by:

- Saleh Shafaghi
- [Pouria Golsorkhi](https://github.com/PouriaGolsorkhi)
- [Hamidreza Bayat](https://github.com/Hamidrezabayatdev)
- [Saeed Geshani](https://github.com/SaeedGeshani)
- [Soroush Ghorbani Faraz](https://github.com/soroush83faraz)

This repository is a mirror of the team's private repo with full history;
committed dev-only credentials were scrubbed before publishing.

## Prerequisites

- Docker + Docker Compose v2 (2.20+ for the root `include:`)
- ~5 GB free disk for images/build cache
- For non-Docker runs: Node.js 22.x

## Quick start (full stack)

```bash
# 1. Backend config: copy the template and fill in real values
cp backend/.env.example backend/.env
#    - generate secrets:  openssl rand -hex 32   (ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET)
#    - set SMTP_USER / SMTP_PASS for email OTP

# 2. Bring everything up from the repo root
docker compose up --build
```

Services (host ports):

| Service        | URL / Port                  | Notes                                  |
| -------------- | --------------------------- | -------------------------------------- |
| Frontend       | http://localhost:3000       | Next.js                                |
| Backend API    | http://localhost:3004       | `/health`, `/ready`, `/docs`           |
| Postgres       | 127.0.0.1:5433              | PostGIS 17; loopback-only              |
| Redis          | 127.0.0.1:16379             | loopback-only                          |
| MinIO (S3)     | 127.0.0.1:9000 / :9001      | API / console; loopback-only           |

The backend waits for Postgres/Redis health and the MinIO bucket before starting,
then runs `prisma migrate deploy` and boots.

## Seeding

There are two kinds of seed data:

- **Reference catalog** (activities) — required for the app to work (event creation
  and the frontend showcase depend on it). Idempotent, so it is safe to re-run.
  **This is the only seed to run in production:**
  ```bash
  docker compose exec backend node prisma/seedActivities.js
  ```
- **Demo data** (fake users, events, chat messages) — **local/dev only.** Runs all
  four seeds in dependency order (activities → users → events → messages):
  ```bash
  docker compose exec backend npm run seed
  ```
  Do **not** run this against a production database.

> Seeds read `DATABASE_URL` from the environment, so run them **inside the
> container** (as above) where the `postgres` hostname resolves. To run from the
> host, override `DATABASE_URL` to the `localhost:5433` variant first.

## Backend without Docker

```bash
cd backend
cp .env.example .env
# switch the *_URL vars to the localhost variants noted in the file:
#   DATABASE_URL=...@localhost:5433/outdoor_activities
#   REDIS_URL=redis://localhost:16379
npm ci
npx prisma migrate deploy
npm start
```

`src/config/env.js` validates required vars at boot and fails fast with a clear
message if any are missing or still set to a placeholder.

## Logging & observability

The backend uses structured logging via [pino](https://getpino.io) + `pino-http`
(configured in [`backend/src/config/logger.js`](backend/src/config/logger.js)).

- **Format** — pretty-printed and colorized in development; **structured JSON**
  when `NODE_ENV=production` (ready for a log collector such as Loki, ELK, or
  CloudWatch). Logs are written to `stdout`.
- **Level** — set `LOG_LEVEL` (`trace | debug | info | warn | error | fatal`,
  default `info`).
- **Request logging** — every HTTP request is logged with a **correlation id**,
  method, path, status code, and latency. The id is taken from an incoming
  `x-request-id` header (or generated) and echoed back on the response
  `x-request-id` header, so a single request can be traced end to end. The log
  level scales with the response status (`5xx` → `error`, `4xx` → `warn`, else
  `info`). The `/health` and `/ready` probes are not logged (to avoid noise from
  the container healthcheck).
- **Per-request logger** — handlers/middleware use `req.log`, a child logger that
  automatically tags every line with that request's correlation id.
- **Redaction** — auth headers (`authorization`, `cookie`, `x-internal-key`) and
  sensitive fields (`password`, `passwordHash`, `token`, `accessToken`,
  `refreshToken`, `codeHash`) are automatically replaced with `[redacted]`.
- **No secrets in logs** — OTP verification codes are never logged.

View logs:

```bash
docker compose logs -f backend            # follow
docker compose logs backend | tail -100   # recent lines
```

Health endpoints for orchestration / uptime checks:

- `GET /health` — liveness (cheap, no dependencies; used by the container HEALTHCHECK)
- `GET /ready` — readiness (verifies Postgres + Redis are reachable; `200` ready / `503` not)

## Dev DB browser (Prisma Studio)

```bash
cd backend
docker compose --profile dev up prisma-studio   # http://localhost:5555
```

## Production notes

- **Secrets:** never commit `backend/.env`. Provide `ACCESS_TOKEN_SECRET`,
  `REFRESH_TOKEN_SECRET`, `INTERNAL_EXPORT_KEY`, DB and MinIO credentials, and
  SMTP creds per environment. Use strong, unique values.
- **Logging:** set `NODE_ENV=production` so logs are emitted as JSON, and ship the
  backend's stdout to your log aggregator. Tune verbosity with `LOG_LEVEL`.
- **Public URLs:** set `S3_PUBLIC_BASE_URL` to the browser-reachable object-store
  origin, `CORS_ORIGINS` to your real frontend origin(s), and build the frontend
  with `--build-arg NEXT_PUBLIC_API_BASE_URL=https://api.your-domain` (it is
  compiled into the client bundle at build time, not read at runtime).
- **Database:** the target Postgres must have **PostGIS** available, and the
  migration user must be able to `CREATE EXTENSION` (superuser or an
  `rds_superuser`-style grant on managed Postgres).
- **TLS:** the stack serves plain HTTP. Terminate TLS at a reverse proxy in front
  of the backend/frontend for any public deployment.
- **CI:** `.github/workflows/ci.yml` installs from the lockfile, applies
  migrations to a throwaway PostGIS database, and smoke-boots the server.
```

