# Deployment

Joino runs on a single VPS behind Caddy (HTTPS via Let's Encrypt for
`joinoo.ir` / `www.joinoo.ir` / `api.joinoo.ir` — see `docs/domain-cutover.md`).
Deployment is
**pull-based**: the server watches `main` and deploys itself. GitHub-runner →
VPS SSH is blocked by network filtering, so a push-based deploy can't reach the
box — the VPS pulling from GitHub is what works.

## How a deploy happens

1. You get code onto `main` (push, or merge a branch into it).
2. GitHub Actions runs CI (`backend` / `frontend` / `secret-scan`) — the quality gate.
3. On the VPS, `joino-deploy.timer` fires every ~2 min → runs `joino-deploy`, which:
   - `git fetch`es and compares `HEAD` to `origin/main`;
   - if unchanged, exits immediately (cheap);
   - if changed: `git reset --hard origin/main`, then
     `docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.https.yml up --build -d`, then prunes old images.

A failed build leaves the currently-running containers untouched — a bad commit
can't take the site down.

## Files

- `joino-deploy.sh` → installed at `/usr/local/bin/joino-deploy`
- `joino-deploy.service` / `joino-deploy.timer` → installed in `/etc/systemd/system/`

## Operating it

```bash
# watch deploys live
journalctl -u joino-deploy.service -f

# force a deploy right now (don't wait for the timer)
joino-deploy

# timer status / next run
systemctl list-timers joino-deploy.timer

# pause / resume auto-deploy
systemctl stop joino-deploy.timer
systemctl start joino-deploy.timer
```

## Install / update on a fresh box

```bash
cd /opt/joino
cp deploy/joino-deploy.sh /usr/local/bin/joino-deploy && chmod +x /usr/local/bin/joino-deploy
cp deploy/joino-deploy.service deploy/joino-deploy.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now joino-deploy.timer
```

> If the API host/domain changes, update `API_URL` in `joino-deploy.sh`, re-copy
> it to `/usr/local/bin/joino-deploy`, and rebuild the frontend (its API URL is
> baked in at build time).
