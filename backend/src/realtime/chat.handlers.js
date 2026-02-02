// src/realtime/chat.handlers.js
const chatService = require("../modules/chat/chat.service");

module.exports = function registerChatHandlers(io, socket) {
  socket.on("chat:join", async ({ chatId }, ack) => {
    try {
      if (!chatId) throw new Error("chatId required");

      await chatService.assertCanJoinChat({
        userId: socket.user.id,
        chatId,
      });

      socket.join(`chat:${chatId}`);
      ack?.({ ok: true });
    } catch (e) {
      ack?.({ ok: false, error: e.message });
    }
  });

  socket.on("chat:leave", ({ chatId }, ack) => {
    if (chatId) socket.leave(`chat:${chatId}`);
    ack?.({ ok: true });
  });
};
