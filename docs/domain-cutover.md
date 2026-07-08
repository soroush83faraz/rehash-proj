# Domain cutover: nip.io → joinoo.ir

Moving from the temporary `*.176.97.218.190.nip.io` names to the real domain.
The compose topology is unchanged — only the **Caddyfile hostnames** and a few
**env values** differ. Caddy obtains real Let's Encrypt certs directly (no
Cloudflare proxy, no Flexible SSL).

| Role | Host |
|------|------|
| Frontend | `joinoo.ir`, `www.joinoo.ir` |
| API (REST + Socket.IO) | `api.joinoo.ir` |
| VPS public IP | `176.97.218.190` |

Public entrypoint = **Caddy only** (`:80` / `:443`). Backend `3004`, frontend
`3000`, Postgres, Redis, and MinIO are never published — Caddy reaches them over
the internal docker network by service name.

## 1. IRNIC
Set the domain's nameservers to the **two Cloudflare nameservers** shown in your
Cloudflare dashboard after you add `joinoo.ir`.

## 2. Cloudflare DNS (DNS-only / grey cloud)
```
A   @     176.97.218.190   DNS only
A   www   176.97.218.190   DNS only
A   api   176.97.218.190   DNS only
```
Keep proxy **OFF** (grey cloud) — Caddy terminates TLS itself. Do NOT use
Flexible SSL.

Wait for propagation, then verify from the VPS:
```bash
getent hosts joinoo.ir www.joinoo.ir api.joinoo.ir   # each should print 176.97.218.190
```

## 3. Firewall (only if ufw is used)
```bash
sudo ufw allow OpenSSH
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
sudo ufw status
```
Do **NOT** open `3000`, `3004`, `5432`, `6379`, or the MinIO ports — they must
stay private. (Note: docker publishes ports via iptables and can bypass ufw; the
internal services here are bound to `127.0.0.1` / the docker network, which is
what actually keeps them private.)

## 4. Server config
The repo changes (Caddyfile + baked API URL + docs) deploy automatically. The
two things that must be set **on the box** (not in git):

`backend/.env`:
```
CORS_ORIGINS=https://joinoo.ir,https://www.joinoo.ir
COOKIE_DOMAIN=.joinoo.ir
NODE_ENV=production            # already set
```

## 5. Cut over (after DNS resolves)
```bash
cd /opt/joino
systemctl stop joino-deploy.timer          # pause auto-deploy during cutover
git pull origin main
sed -i 's#^CORS_ORIGINS=.*#CORS_ORIGINS=https://joinoo.ir,https://www.joinoo.ir#' backend/.env
sed -i '/^COOKIE_DOMAIN=/d' backend/.env; echo 'COOKIE_DOMAIN=.joinoo.ir' >> backend/.env
cp deploy/joino-deploy.sh /usr/local/bin/joino-deploy && chmod +x /usr/local/bin/joino-deploy
# Force a rebuild with the new baked API URL + reload Caddy. (Don't call
# `joino-deploy` here — it no-ops when git is already synced, which it will be.)
NEXT_PUBLIC_API_BASE_URL=https://api.joinoo.ir ./scripts/compose-domain.sh up -d --build
./scripts/compose-domain.sh exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl start joino-deploy.timer          # resume auto-deploy
```

## 6. Verify
```bash
./scripts/compose-domain.sh ps
curl -fsS http://127.0.0.1:3004/health                     # on-box backend
curl -fsS https://api.joinoo.ir/health                     # public API over HTTPS
curl -I  https://joinoo.ir
curl -I  https://www.joinoo.ir
./scripts/compose-domain.sh logs --tail 80 caddy           # look for "certificate obtained"
```
Before DNS propagates you can still test the box directly:
```bash
curl --resolve api.joinoo.ir:443:176.97.218.190 https://api.joinoo.ir/health
curl --resolve joinoo.ir:443:176.97.218.190 -I https://joinoo.ir
```

## 7. After it's confirmed
- Log in on `https://joinoo.ir` — sessions work because the cookie is scoped to
  `.joinoo.ir`, shared across `joinoo.ir` / `www.joinoo.ir` / `api.joinoo.ir`.
- Once stable, you may delete the nip.io blocks from the `Caddyfile`.
- Cloudflare can move to **proxied (orange cloud)** later, but that changes the
  TLS story (Cloudflare edge cert + origin cert / "Full (strict)"), so keep it
  **DNS-only** until you deliberately plan that.
