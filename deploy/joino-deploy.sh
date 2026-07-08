#!/usr/bin/env bash
# Pull-based deploy: check GitHub for a new commit on main and, if there is one,
# sync the repo and rebuild/restart the stack. Run periodically by
# joino-deploy.timer. Safe to run by hand too:  joino-deploy
#
# Copied to /usr/local/bin/joino-deploy so `git reset` below can't modify the
# script mid-run. Update it with:  cp deploy/joino-deploy.sh /usr/local/bin/joino-deploy
set -euo pipefail

REPO_DIR="/opt/joino"
API_URL="https://api.joinoo.ir"
COMPOSE=(-f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.https.yml)

cd "$REPO_DIR"

git fetch --quiet --prune origin
LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/main)"

if [ "$LOCAL" = "$REMOTE" ]; then
  exit 0   # already up to date — nothing to do (cheap, runs every couple minutes)
fi

echo "[joino-deploy] main $(git rev-parse --short HEAD) -> $(git rev-parse --short origin/main); deploying..."
git reset --hard origin/main

# NEXT_PUBLIC_API_BASE_URL is baked into the frontend at BUILD time, so it must
# be exported for the (re)build. A failed build leaves the running containers
# untouched, so a bad commit doesn't take the site down.
export NEXT_PUBLIC_API_BASE_URL="$API_URL"
docker compose "${COMPOSE[@]}" up --build -d

# Compose does NOT recreate Caddy just because the mounted Caddyfile changed, so
# gracefully reload it to pick up any hostname/routing edits (no-op if unchanged).
docker compose "${COMPOSE[@]}" exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || true

docker image prune -f

echo "[joino-deploy] deploy complete: $(git rev-parse --short HEAD)"
