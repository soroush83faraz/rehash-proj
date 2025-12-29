// src/middleware/exportSession.middleware.js
const crypto = require("crypto");

const COOKIE_NAME = "export_session";
const DEFAULT_TTL_SECONDS = 15 * 60; // 15 minutes

function b64urlEncode(str) {
  return Buffer.from(str, "utf8")
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function b64urlDecode(str) {
  const pad = 4 - (str.length % 4 || 4);
  const base64 = (str + "=".repeat(pad)).replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf8");
}

function sign(payloadB64, secret) {
  return crypto.createHmac("sha256", secret).update(payloadB64).digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function makeToken(secret, ttlSeconds = DEFAULT_TTL_SECONDS) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = { exp };
  const payloadJson = JSON.stringify(payload);
  const payloadB64 = b64urlEncode(payloadJson);
  const sig = sign(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== "string") return { ok: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "format" };

  const [payloadB64, sig] = parts;
  const expected = sign(payloadB64, secret);
  if (sig !== expected) return { ok: false, reason: "signature" };

  let payload;
  try {
    payload = JSON.parse(b64urlDecode(payloadB64));
  } catch {
    return { ok: false, reason: "payload" };
  }

  if (!payload.exp || typeof payload.exp !== "number") return { ok: false, reason: "payload" };
  const now = Math.floor(Date.now() / 1000);
  if (now >= payload.exp) return { ok: false, reason: "expired" };

  return { ok: true, payload };
}

// 1) برای ساخت session (با x-internal-key)
exports.requireInternalKey = (req, res, next) => {
  const requiredKey = process.env.INTERNAL_EXPORT_KEY;
  if (!requiredKey) {
    return res.status(500).json({
      code: "INTERNAL_KEY_NOT_CONFIGURED",
      message: "INTERNAL_EXPORT_KEY is not configured",
    });
  }

  const providedKey = req.headers["x-internal-key"];
  if (!providedKey || String(providedKey) !== String(requiredKey)) {
    return res.status(403).json({ code: "FORBIDDEN", message: "Forbidden" });
  }

  next();
};

// 2) برای دانلود (با cookie)
exports.requireExportSession = (req, res, next) => {
  const secret = process.env.INTERNAL_EXPORT_KEY;
  if (!secret) {
    return res.status(500).json({
      code: "INTERNAL_KEY_NOT_CONFIGURED",
      message: "INTERNAL_EXPORT_KEY is not configured",
    });
  }

  const token = req.cookies?.[COOKIE_NAME];
  const v = verifyToken(token, secret);
  if (!v.ok) {
    const code =
      v.reason === "expired" ? "EXPORT_SESSION_EXPIRED" : "EXPORT_SESSION_INVALID";
    return res.status(401).json({ code, message: "Export session is not valid." });
  }

  next();
};

exports.setExportSessionCookie = (res) => {
  const secret = process.env.INTERNAL_EXPORT_KEY;
  const token = makeToken(secret, DEFAULT_TTL_SECONDS);

  // Dev-friendly cookie settings:
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,        // اگر HTTPS داشتی true کن
    maxAge: DEFAULT_TTL_SECONDS * 1000,
    path: "/chat/reports/export",
  });

  const expiresAt = new Date(Date.now() + DEFAULT_TTL_SECONDS * 1000).toISOString();
  return { expiresAt };
};
