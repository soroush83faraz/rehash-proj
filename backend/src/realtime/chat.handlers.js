// src/realtime/chat.handlers.js
const chatService = require("../modules/chat/chat.service");
const { slidingWindowLimit } = require("../utils/rateLimiter");
const log = require("../config/logger").child({ module: "socket:chat" });

// Abuse limits (env-configurable).
const MAX_ROOMS_PER_SOCKET = Number(process.env.MAX_ROOMS_PER_SOCKET || 20);
const JOIN_MAX = Number(process.env.SOCKET_JOIN_MAX || 30);
const JOIN_WINDOW = Number(process.env.SOCKET_JOIN_WINDOW_SEC || 60);

module.exports = function registerChatHandlers(io, socket) {
  socket.on("chat:join", async ({ chatId } = {}, ack) => {
    try {
      if (!chatId) throw { code: "CHAT_ID_REQUIRED" };

      // Throttle join spam per user.
      await slidingWindowLimit(`socket:join:${socket.user.id}`, JOIN_MAX, JOIN_WINDOW);

      // Cap concurrent rooms per socket (socket.rooms includes its own id room).
      if (socket.rooms.size - 1 >= MAX_ROOMS_PER_SOCKET) {
        throw { code: "TOO_MANY_ROOMS" };
      }

      // Membership is validated server-side before joining.
      await chatService.assertCanJoinChat({ userId: socket.user.id, chatId });

      socket.join(`chat:${chatId}`);
      ack?.({ ok: true });
    } catch (e) {
      // Log full detail server-side; return only a safe code to the client.
      log.warn({ err: e, userId: socket.user?.id }, "chat:join rejected");
      ack?.({ ok: false, code: e && e.code ? e.code : "JOIN_FAILED" });
    }
  });

  socket.on("chat:leave", ({ chatId } = {}, ack) => {
    if (chatId) socket.leave(`chat:${chatId}`);
    ack?.({ ok: true });
  });
};
