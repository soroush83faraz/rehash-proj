const crypto = require("crypto");
const prisma = require("../../config/prisma.js");
const { generateAccessToken } = require("../../utils/AccessToken.js");
const { generateRefreshToken } = require("../../utils/refreshToken.js");

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Refresh tokens are persisted ONLY as a SHA-256 hash; the raw value exists
// solely in the client's httpOnly cookie. A DB read no longer yields usable
// tokens. (No schema change: the existing `token` column now holds the hash.)
function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

// -----------------------------------------------------
// Issue new tokens. Accepts an optional Prisma client so it can run inside a
// transaction (atomic rotation).
// -----------------------------------------------------
async function issueTokens(userId, client = prisma) {
  const accessToken = generateAccessToken({ userId });
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await client.refreshToken.create({
    data: {
      userId,
      token: hashToken(refreshToken), // store hash, never the raw token
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

// -----------------------------------------------------
// Rotate an existing refresh token — atomically, with reuse detection.
// -----------------------------------------------------
async function rotateRefreshToken(oldToken) {
  if (!oldToken || typeof oldToken !== "string") {
    throw { status: 401, code: "INVALID_REFRESH_TOKEN", message: "توکن رفرش نامعتبر است" };
  }

  const tokenHash = hashToken(oldToken);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.refreshToken.findUnique({ where: { token: tokenHash } });

    if (!existing) {
      throw { status: 401, code: "INVALID_REFRESH_TOKEN", message: "توکن رفرش نامعتبر است" };
    }

    // Reuse detection: an already-revoked token is being replayed. A token
    // revoked moments ago is almost certainly a benign rotation race (two
    // concurrent /auth/refresh calls, multiple tabs, or a retried request) —
    // NOT theft — so reject just this stale replay and leave the freshly-issued
    // token (and the rest of the family) working. Only a replay after the grace
    // window is treated as theft and revokes the user's entire active set.
    if (existing.revokedAt) {
      const REUSE_GRACE_MS = 20000;
      const revokedAgeMs = Date.now() - new Date(existing.revokedAt).getTime();
      if (revokedAgeMs > REUSE_GRACE_MS) {
        await tx.refreshToken.updateMany({
          where: { userId: existing.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      throw { status: 401, code: "REFRESH_TOKEN_REVOKED", message: "توکن رفرش از قبل استفاده یا باطل شده است" };
    }

    if (existing.expiresAt < new Date()) {
      throw { status: 401, code: "REFRESH_TOKEN_EXPIRED", message: "توکن رفرش منقضی شده است" };
    }

    // Soft-deleted (or missing) users cannot refresh; also clean up their tokens.
    const user = await tx.user.findUnique({
      where: { id: existing.userId },
      select: { deletedAt: true },
    });
    if (!user || user.deletedAt) {
      await tx.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw { status: 401, code: "INVALID_REFRESH_TOKEN", message: "توکن رفرش نامعتبر است" };
    }

    // Rotate: revoke the old token and mint a new pair in the same transaction.
    await tx.refreshToken.update({
      where: { token: tokenHash },
      data: { revokedAt: new Date() },
    });

    return issueTokens(existing.userId, tx);
  });
}

// -----------------------------------------------------
// Revoke all active refresh tokens for a user (password change / soft delete /
// logout-all). Accepts an optional client for transactional use.
// -----------------------------------------------------
async function revokeAllForUser(userId, client = prisma) {
  await client.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// Revoke a single refresh token by its raw value (used by logout).
async function revokeRefreshToken(rawToken, client = prisma) {
  if (!rawToken) return;
  await client.refreshToken.updateMany({
    where: { token: hashToken(rawToken) },
    data: { revokedAt: new Date() },
  });
}

module.exports = {
  hashToken,
  issueTokens,
  rotateRefreshToken,
  revokeAllForUser,
  revokeRefreshToken,
};
