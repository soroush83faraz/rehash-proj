const { verifyAccessToken } = require("../utils/AccessToken");
const { isRevoked } = require("../utils/revocation");

module.exports.requireAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ code: "MISSING_AUTH_HEADER", message: "Missing or malformed Authorization header" });
  }

  const token = header.split(" ")[1];
  const result = verifyAccessToken(token);

  if (!result.ok) {
    if (result.reason === "expired") {
      return res
        .status(401)
        .json({ code: "TOKEN_EXPIRED", message: "Access token expired" });
    }

    return res
      .status(401)
      .json({ code: "TOKEN_INVALID", message: "Access token invalid" });
  }

  // Redis-backed revocation: password change / soft delete / logout-all.
  // One MGET; fails open on Redis errors (see utils/revocation).
  if (await isRevoked(result.payload)) {
    return res
      .status(401)
      .json({ code: "TOKEN_REVOKED", message: "Session has been revoked" });
  }

  req.user = { id: result.payload.userId, jti: result.payload.jti };
  next();
};
