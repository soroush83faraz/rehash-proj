// src/modules/chat/chat.controller.js
const chatService = require("./chat.service.js");
const { setExportSessionCookie } = require("../../middleware/exportSession.middleware");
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

module.exports.createExportSession = async (req, res, next) => {
  try {
    const { expiresAt } = setExportSessionCookie(res);
    return res.status(200).json({ ok: true, expiresAt });
  } catch (err) {
    return next(err);
  }
};

module.exports.exportMessageReports = async (req, res, next) => {
  try {
    const { status, reason, from, to } = req.query;

    const { workbook, count } = await chatService.buildMessageReportsXlsx({
      filters: { status, reason, from, to },
    });

    const filename = `message_reports_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.xlsx`;

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("X-Export-Count", String(count));

    await workbook.xlsx.write(res);
    return res.end();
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
