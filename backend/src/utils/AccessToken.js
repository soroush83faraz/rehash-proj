const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Access-token lifetime is short and configurable. Default 15m (was 120m) so a
// stolen/stale token has a small window; the frontend transparently refreshes.
const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || "15m";

module.exports.generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
    jwtid: crypto.randomUUID(), // unique jti → supports per-token revocation
  });
};

module.exports.verifyAccessToken = (token) => {
  try {
    // Pin the algorithm so a token can't be forced to a different scheme.
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
      algorithms: ["HS256"],
    });
    return { ok: true, payload: decoded };
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return { ok: false, reason: "expired" };
    }
    return { ok: false, reason: "invalid" };
  }
};
