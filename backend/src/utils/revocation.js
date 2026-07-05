const redis = require("../config/redis");
const log = require("../config/logger").child({ module: "revocation" });

// Revocation markers must outlive the longest-lived access token so a token
// issued before a revocation event can never outlive its marker. Default 30 min
// comfortably covers a 15-minute access-token TTL.
const REVOKE_TTL_SEC = Number(process.env.REVOCATION_TTL_SEC || 30 * 60);

const userKey = (userId) => `revoke:user:${userId}`;
const jtiKey = (jti) => `denylist:jti:${jti}`;

// Invalidate EVERY access token issued for this user before now (password
// change, soft delete, forced logout-all). Access tokens carry `iat`; the
// middleware rejects any token whose iat predates this cutoff.
async function revokeUser(userId) {
  if (!userId) return;
  try {
    await redis.set(userKey(userId), Math.floor(Date.now() / 1000), "EX", REVOKE_TTL_SEC);
  } catch (err) {
    log.error({ err }, "failed to set user revocation marker");
  }
}

// Deny a single access token by its jti (e.g., logout of the current session).
async function revokeJti(jti, ttlSec) {
  if (!jti) return;
  try {
    await redis.set(jtiKey(jti), "1", "EX", Math.max(1, Math.floor(ttlSec || REVOKE_TTL_SEC)));
  } catch (err) {
    log.error({ err }, "failed to deny jti");
  }
}

// True if this access-token payload has been revoked. One Redis round-trip
// (MGET). Fails OPEN on Redis errors so a transient Redis outage cannot lock
// every user out of the API.
async function isRevoked(payload) {
  if (!payload) return false;
  try {
    const [cutoff, denied] = await redis.mget(
      userKey(payload.userId),
      payload.jti ? jtiKey(payload.jti) : "denylist:jti:__none__"
    );
    if (denied) return true;
    if (cutoff && typeof payload.iat === "number" && payload.iat < Number(cutoff)) return true;
    return false;
  } catch (err) {
    log.error({ err }, "revocation check failed (failing open)");
    return false;
  }
}

module.exports = { revokeUser, revokeJti, isRevoked, REVOKE_TTL_SEC };
