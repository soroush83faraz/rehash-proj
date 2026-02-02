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

module.exports = {
  initPublisher,
  emitNewMessage,
  emitMessageDeleted,
};
