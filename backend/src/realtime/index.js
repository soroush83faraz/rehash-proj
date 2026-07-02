// src/realtime/index.js
const socketRequireAuth = require("./auth.middleware");
const registerChatHandlers = require("./chat.handlers");
const { initPublisher } = require("./chat.publisher");
const log = require("../config/logger").child({ module: "socket" });

module.exports = function initSockets(io) {
  // allow REST controllers to emit socket events
  initPublisher(io);

  // socket-level auth
  io.use(socketRequireAuth);

  io.on("connection", (socket) => {
    log.info({ socketId: socket.id, userId: socket.user.id }, "socket connected");

    registerChatHandlers(io, socket);

    socket.on("disconnect", (reason) => {
      log.info({ socketId: socket.id, reason }, "socket disconnected");
    });
  });
};
