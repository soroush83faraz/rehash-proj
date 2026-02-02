// src/modules/chat/chat.controller.js
const chatService = require("./chat.service.js");
const {
  emitNewMessage,
  emitMessageDeleted,
} = require("../../realtime/chat.publisher");

module.exports.getMessages = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const chatId = req.params.chatId;

    const result = await chatService.getMessages({ userId, chatId, query: req.query });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

module.exports.sendMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const chatId = req.params.chatId;

    const result = await chatService.sendMessage({ userId, chatId, body: req.body });

    emitNewMessage(chatId, result.message);
    res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

module.exports.reportMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const messageId = req.params.messageId;

    const result = await chatService.reportMessage({ userId, messageId, body: req.body });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};


module.exports.deleteMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {chatId, messageId} = req.params;

    const result = await chatService.deleteMessage({userId, chatId, messageId});

    emitMessageDeleted(req.params.chatId, req.params.messageId);
    return res.status(200).json(result.message);
  } catch (err) {
    return next (err);
  }
};
