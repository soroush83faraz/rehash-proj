// src/realtime/index.js
const socketRequireAuth = require("./auth.middleware");
const registerChatHandlers = require("./chat.handlers");
const { initPublisher } = require("./chat.publisher");
const { isRevoked } = require("../utils/revocation");
const log = require("../config/logger").child({ module: "socket" });

// How often to re-check that a live socket's session is still valid.
const REVALIDATE_MS = Number(process.env.SOCKET_REVALIDATE_MS || 60000);

module.exports = function initSockets(io) {
  // allow REST controllers to emit socket events
  initPublisher(io);

  // socket-level auth
  io.use(socketRequireAuth);

  io.on("connection", (socket) => {
    log.info({ socketId: socket.id, userId: socket.user.id }, "socket connected");

    registerChatHandlers(io, socket);

    const payload = socket.data.payload || {};

    // 1) Hard-disconnect when the access token expires — a socket must not stay
    //    authenticated forever after its token has expired.
    let expiryTimer = null;
    if (typeof payload.exp === "number") {
      const ms = payload.exp * 1000 - Date.now();
      if (ms <= 0) {
        socket.disconnect(true);
        return;
      }
      expiryTimer = setTimeout(() => {
        socket.emit("auth:expired");
        socket.disconnect(true);
      }, ms);
    }

    // 2) Periodically re-check revocation (password change / soft delete /
    //    logout-all) via the Redis denylist. Cheap; no DB query.
    const revalidateTimer = setInterval(async () => {
      try {
        if (await isRevoked(socket.data.payload)) {
          socket.emit("auth:revoked");
          socket.disconnect(true);
        }
      } catch (_) {
        /* fail open — a Redis blip must not drop all sockets */
      }
    }, REVALIDATE_MS);

    socket.on("disconnect", (reason) => {
      if (expiryTimer) clearTimeout(expiryTimer);
      clearInterval(revalidateTimer);
      log.info({ socketId: socket.id, reason }, "socket disconnected");
    });
  });
};
