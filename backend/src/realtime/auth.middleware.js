// src/realtime/auth.middleware.js
const { verifyAccessToken } = require("../utils/AccessToken");

module.exports = function socketRequireAuth(socket, next) {
  const header = socket.handshake.headers.authorization;
  const tokenFromAuth = socket.handshake.auth?.token;

  let token = null;

  if (header && header.startsWith("Bearer ")) {
    token = header.split(" ")[1];
  } else if (tokenFromAuth) {
    token = tokenFromAuth;
  }

  if (!token) return next(new Error("MISSING_AUTH_HEADER"));

  const result = verifyAccessToken(token);

  if (!result.ok) {
    if (result.reason === "expired") return next(new Error("TOKEN_EXPIRED"));
    return next(new Error("TOKEN_INVALID"));
  }

  // mirror req.user from Express
  socket.user = { id: result.payload.userId };
  // socket.data is what RemoteSocket exposes (used for room eviction + periodic
  // revalidation): keep the userId and the full payload (for iat/exp/jti).
  socket.data.userId = result.payload.userId;
  socket.data.payload = result.payload;
  next();
};
