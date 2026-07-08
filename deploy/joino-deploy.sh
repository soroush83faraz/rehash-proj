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

# The Caddyfile is a single-file bind mount; `git reset` replaces it with a NEW
# inode that the running Caddy container cannot see (and `caddy reload` would
# read that stale mount). So when the Caddyfile actually changed, RECREATE Caddy
# to re-bind the mount and load the new config + fetch any new certs.
if ! git diff --quiet "$LOCAL" "$REMOTE" -- Caddyfile; then
  echo "[joino-deploy] Caddyfile changed — recreating caddy"
  docker compose "${COMPOSE[@]}" up -d --force-recreate caddy
fi

docker image prune -f

echo "[joino-deploy] deploy complete: $(git rev-parse --short HEAD)"
