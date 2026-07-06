# Security & Reliability Hardening

This document summarizes the backend security, reliability, scalability, and
realtime hardening implemented across Phases 1–5, how the key mechanisms work,
the environment variables that control them, remaining risks, and the manual
actions (secret rotation / git-history cleanup) that must be performed outside
the codebase.

DevOps deployment automation (CI/CD image build & deploy, VPS provisioning,
blue-green, monitoring dashboards, backups) is intentionally **out of scope** and
belongs to a later phase (see "Deferred to later DevOps phases").

---

## What was fixed (by phase)

**Phase 1 – critical**
- SQL injection in event search and event-update location → parameterized `Prisma.sql`.
- Login / OTP / registration-code brute-force protection (Redis limiter + attempt caps).
- `/report/export/dev` disabled in production; helmet + secure cookies + `trust proxy`.
- Dependency audit fixes; secret-scanning wired into CI.

**Phase 2 – security & reliability**
- Password change requires + verifies current password, enforces a strength policy.
- Soft-deleted users blocked at login / OTP / refresh; tokens revoked on delete.
- Refresh tokens stored as SHA-256 hashes; atomic rotation with reuse detection.
- Event-join capacity race fixed (`SELECT … FOR UPDATE`, `P2002` → 409).
- Frontend single-flight refresh; generic 500 error responses; outbound timeouts.

**Phase 3 – remaining security**
- Access-token TTL 120m → 15m (configurable), pinned HS256, unique `jti`.
- Redis-backed revocation (per-user cutoff + per-`jti` denylist), checked in `requireAuth`.
- Registration enforces the shared password policy.
- Global per-IP rate limiter; CORS no-origin rejection in production; 32kb JSON body cap.
- Public profile drops exact birthdate/gender (coarse `age` only).

**Phase 4 – scalability**
- Search radius clamp + array-input caps; bounded, rate-limited report export.
- GiST spatial index on `Event.location`; `MessageReport(status, createdAt)` index.

**Phase 5 – realtime**
- Chat send flood limits; Socket.IO join throttle + max-rooms-per-socket.
- Room eviction on leave/remove/event-end; socket auth revalidation (expiry + Redis denylist).
- Realtime handlers return safe error codes only.

---

## Rate limiting

All limiting uses a Redis-backed sliding window (`src/utils/rateLimiter.js`).

- **Global baseline**: per-IP limit on every route except `/health` and `/ready`
  (`GLOBAL_RATE_LIMIT_MAX` / `GLOBAL_RATE_LIMIT_WINDOW_SEC`, default 200/60s).
  Fails **open** if Redis is unavailable (availability over strictness).
- **Auth**: login (per IP + per identifier), OTP/registration-code *send* (cooldown +
  hourly), and *verify* attempt counters that burn the code after N failures.
- **Report export**: per-IP limit on `/report/export` and `/report/export/session`.
- **Chat**: per-user-per-chat send limit; per-user socket-join throttle.
- All limit breaches return a consistent `429` with code `LIMIT_EXCEEDED` /
  `TOO_MANY_REQUESTS` via the shared error middleware.

## Token lifecycle

- **Access token**: JWT (HS256, algorithm-pinned), `ACCESS_TOKEN_TTL` (default 15m),
  payload `{ userId, jti }`. Held only in frontend memory (never localStorage).
- **Refresh token**: 48-byte random value returned to the client in an `httpOnly`,
  `SameSite=strict`, prod-`Secure` cookie; **stored only as a SHA-256 hash** in
  `RefreshToken.token`. 30-day expiry.
- **Rotation**: `/auth/refresh` rotates atomically inside a transaction — the old
  token is revoked and a new pair issued in one commit.
- **Reuse detection**: presenting an already-revoked refresh token revokes the
  user's entire active token set (broad revoke-all; see "family tracking" below).
- **Revocation (Redis)**: `revoke:user:<id>` cutoff (set on password change /
  soft delete) invalidates all access tokens issued before it; `denylist:jti:<jti>`
  denies individual tokens. `requireAuth` performs one `MGET` and fails open on
  Redis errors. Sockets re-check the denylist periodically and disconnect at token
  expiry.

## CORS

- Allowed browser origins come from `CORS_ORIGINS` (comma-separated).
- In production, requests with **no Origin** header are rejected unless
  `CORS_ALLOW_NO_ORIGIN=true`. Development allows no-origin for convenience.
- The Socket.IO layer mirrors the same policy.

## Profile PII

- `GET /profile/:id` (public) returns `firstName`, `lastName`, `nickname`,
  `avatarUrl`, `favoriteActivities`, and a coarse integer `age` — **no exact
  birthdate and no gender**. The owner's `GET /profile` is unchanged.

---

## Production environment variables

Required (unchanged): `DATABASE_URL`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`,
`REDIS_URL`, `CORS_ORIGINS`, plus `INTERNAL_EXPORT_KEY`, S3/SMTP as used.

Set in production: **`NODE_ENV=production`** (enables secure cookies, trust proxy,
docs gating, `/report/export/dev` removal, and rejection of default/weak
credentials at startup).

New optional tunables (safe defaults shown):

| Variable | Default | Purpose |
|---|---|---|
| `ACCESS_TOKEN_TTL` | `15m` | Access-token lifetime |
| `REVOCATION_TTL_SEC` | `1800` | Redis revocation-marker TTL |
| `GLOBAL_RATE_LIMIT_MAX` | `200` | Global requests / window / IP |
| `GLOBAL_RATE_LIMIT_WINDOW_SEC` | `60` | Global limit window |
| `JSON_BODY_LIMIT` | `32kb` | Max JSON body size |
| `CORS_ALLOW_NO_ORIGIN` | `false` (prod) | Allow no-Origin requests in prod |
| `MAX_SEARCH_DIST_METERS` | `200000` | Search radius clamp |
| `MAX_ARRAY_INPUT` | `50` | Max array items in search filters |
| `MAX_FAVORITE_ACTIVITIES` | `100` | Max favorites per profile |
| `MAX_EXPORT_ROWS` | `5000` | Report export row cap |
| `EXPORT_RATE_LIMIT_MAX` / `_WINDOW_SEC` | `10` / `3600` | Export throttle |
| `CHAT_SEND_MAX` / `CHAT_SEND_WINDOW_SEC` | `10` / `10` | Chat send flood limit |
| `MAX_ROOMS_PER_SOCKET` | `20` | Rooms per socket |
| `SOCKET_JOIN_MAX` / `SOCKET_JOIN_WINDOW_SEC` | `30` / `60` | Socket join throttle |
| `SOCKET_REVALIDATE_MS` | `60000` | Socket revalidation interval |

---

## Known remaining risks

- **Access tokens live up to `ACCESS_TOKEN_TTL` (15m)** after revocation only if the
  Redis denylist is bypassed (e.g., Redis outage — `requireAuth` fails open). Under
  normal operation revocation is immediate.
- **Refresh-token reuse detection is broad** (revoke-all per user), not per-family —
  see the migration plan below.
- **Offset pagination** is still used for event search (clamped). Keyset pagination is
  recommended for very large datasets (would change the cursor contract).
- **Frontend map search debounce/cancellation** is a recommended follow-up (the hook
  already de-dups in-flight requests; the map view is under active development).
- **Report export includes message content + user IDs** by design (moderation); it is
  privileged, rate-limited, and row-capped, but is not tenant-scoped.
- Integration behaviors (rotation, reuse, join race, rate limiter, PII, export) are
  covered by a documented test plan; automated unit tests cover password policy, token
  hashing/jti/TTL, and error handling. Full integration tests are **Not verified**.

## Refresh-token family tracking (deferred migration plan)

Current behavior revokes all of a user's tokens on reuse. Per-family scoping needs a
schema change:

1. `schema.prisma`: add `familyId String?` + `@@index([familyId])` to `RefreshToken`.
2. Migration: `ALTER TABLE "RefreshToken" ADD COLUMN "familyId" TEXT;`
   `CREATE INDEX "RefreshToken_familyId_idx" ON "RefreshToken" ("familyId");`
3. `token.service`: set `familyId` = a new UUID on login/OTP issue, carry it through
   rotation, and on reuse revoke only `where: { familyId }`.

Left out of this phase to avoid a schema migration; behavior remains correct (broader).

---

## Manual actions still required (outside the codebase)

**Rotate every secret that was ever committed** (treat as compromised):
`ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `INTERNAL_EXPORT_KEY`, database
credentials, MinIO/S3 credentials (`S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`,
`MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD`), SMTP/Gmail app password (`SMTP_PASS`),
and the SMS provider key (`KAVENEGAR_API_KEY`) if set.

Generate strong secrets: `openssl rand -hex 32`.

**Clean git history** (the old `.env` with a live Gmail app password is in history).
Do this yourself — it rewrites history and requires a force-push and coordination:

    # Option A — git-filter-repo (recommended)
    pip install git-filter-repo
    git filter-repo --path backend/.env --invert-paths

    # Option B — BFG
    bfg --delete-files .env
    git reflog expire --expire=now --all && git gc --prune=now --aggressive

    # then (coordinate with collaborators):
    git push --force-with-lease --all

**Impact:** rotating `ACCESS_TOKEN_SECRET` / `REFRESH_TOKEN_SECRET` and switching to
hashed refresh storage invalidates existing sessions — **users must log in again** once.

**Verify no tracked secrets** (run locally after installing gitleaks):

    npm run scan:secrets                 # working-tree scan
    gitleaks detect --redact             # full-history scan (before/after cleanup)

---

## How to run tests / audits / validation

    # backend
    cd backend
    npm test                # unit tests (node:test)
    npm run test:schema     # prisma validate
    npm audit

    # frontend
    cd frontend
    npm run lint
    npx tsc --noEmit
    npm audit

    # production config (from repo root)
    npm run validate:prod   # asserts NODE_ENV=production, no 0.0.0.0, no prisma-studio
    npm run scan:secrets    # gitleaks (must be installed locally)

---

## Deferred to later DevOps phases (Phase 7+)

CI/CD image build & deploy, VPS deployment automation, blue-green/rolling
deployment, monitoring/alerting dashboards, log aggregation, automated database
backups & restore drills, and reverse-proxy/TLS provisioning. This phase stops
before all of the above.
