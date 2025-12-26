// src/modules/chat/chat.controller.js
const chatService = require("./chat.service.js");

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
    return res.status(200).json(result);
  } catch (err) {
    return next (err);
  }
};
