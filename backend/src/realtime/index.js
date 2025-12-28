// src/realtime/index.js
const socketRequireAuth = require("./auth.middleware");
const registerChatHandlers = require("./chat.handlers");
const { initPublisher } = require("./chat.publisher");

module.exports = function initSockets(io) {
  // allow REST controllers to emit socket events
  initPublisher(io);

  // socket-level auth
  io.use(socketRequireAuth);

  io.on("connection", (socket) => {
    console.log("socket connected:", socket.id, socket.user.id);

    registerChatHandlers(io, socket);

    socket.on("disconnect", (reason) => {
      console.log("socket disconnected:", socket.id, reason);
    });
  });
};
