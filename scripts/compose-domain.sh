#!/usr/bin/env bash
# Convenience wrapper for the production (domain + Caddy/HTTPS) compose set.
# The domain deploy reuses the existing Caddy overlay (docker-compose.https.yml) —
# only the Caddyfile hostnames and the env differ between nip.io and the domain,
# not the compose topology.
#
# Usage:
#   ./scripts/compose-domain.sh config
#   NEXT_PUBLIC_API_BASE_URL=https://api.joinoo.ir ./scripts/compose-domain.sh up -d --build
#   ./scripts/compose-domain.sh ps
#   ./scripts/compose-domain.sh logs --tail 50 backend
#   ./scripts/compose-domain.sh logs --tail 50 caddy
#
# NOTE: the frontend's API URL is baked at BUILD time, so export
# NEXT_PUBLIC_API_BASE_URL for any command that (re)builds the frontend.
set -euo pipefail
cd "$(dirname "$0")/.."
exec docker compose \
  -f docker-compose.yml \
  -f docker-compose.prod.yml \
  -f docker-compose.https.yml \
  "$@"
