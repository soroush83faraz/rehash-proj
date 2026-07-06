#!/usr/bin/env bash
# Validate the production Docker Compose configuration.
#   npm run validate:prod        (from repo root)
#   bash scripts/validate-prod-config.sh
#
# Asserts that the production overlay:
#   - runs the backend with NODE_ENV=production
#   - does NOT expose any service on 0.0.0.0 (reverse-proxy only)
#   - does NOT enable the dev-only Prisma Studio service
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CONFIG="$(docker compose -f docker-compose.yml -f docker-compose.prod.yml config 2>/dev/null)"

fail() { echo "FAIL: $1" >&2; exit 1; }

echo "$CONFIG" | grep -q "NODE_ENV: production" \
  || fail "backend NODE_ENV is not 'production' in the production config"

if echo "$CONFIG" | grep -q "0.0.0.0"; then
  fail "a service is published on 0.0.0.0 (public) in the production config"
fi

if echo "$CONFIG" | grep -q "prisma-studio:"; then
  fail "dev-only prisma-studio is present in the production config"
fi

echo "OK: production compose config valid — NODE_ENV=production, no 0.0.0.0 exposure, no prisma-studio."
