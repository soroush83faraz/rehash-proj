// src/realtime/chat.publisher.js
let ioRef = null;

function initPublisher(io) {
  ioRef = io;
}

function emitNewMessage(chatId, message) {
  if (!ioRef) return;
  ioRef.to(`chat:${chatId}`).emit("chat:new_message", {
    chatId,
    message,
  });
}

function emitMessageDeleted(chatId, messageId) {
  if (!ioRef) return;
  ioRef.to(`chat:${chatId}`).emit("chat:message_deleted", {
    chatId,
    messageId,
  });
}

// Force a specific user's sockets out of a chat room (left / removed from event).
// Best-effort: realtime failures must never break the underlying HTTP action.
async function evictUserFromChat(chatId, userId) {
  if (!ioRef || !chatId || !userId) return;
  const room = `chat:${chatId}`;
  try {
    const sockets = await ioRef.in(room).fetchSockets();
    for (const s of sockets) {
      if (s.data && s.data.userId === userId) {
        s.emit("chat:evicted", { chatId });
        s.leave(room);
      }
    }
  } catch (_) {
    /* best-effort */
  }
}

// Force everyone out of a chat room (event ended).
async function evictAllFromChat(chatId) {
  if (!ioRef || !chatId) return;
  try {
    ioRef.in(`chat:${chatId}`).socketsLeave(`chat:${chatId}`);
  } catch (_) {
    /* best-effort */
  }
}

module.exports = {
  initPublisher,
  emitNewMessage,
  emitMessageDeleted,
  evictUserFromChat,
  evictAllFromChat,
};
