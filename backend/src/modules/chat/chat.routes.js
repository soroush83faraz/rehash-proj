// src/modules/chat/chat.routes.js
const router = require("express").Router();
const { requireAuth } = require("../../middleware/auth.middleware.js");
const controller = require("./chat.controller.js");
const {
  requireInternalKey,
  requireExportSession,
} = require("../../middleware/exportSession.middleware.js");

/**
 * @openapi
 * tags:
 *   - name: Chat
 *     description: Chat messages (list + send + delete + report + export)
 *   - name: Realtime
 *     description: Socket.IO realtime events for chat
 */

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *
 *   schemas:
 *     ChatSender:
 *       type: object
 *       properties:
 *         nickname:
 *           type: string
 *           nullable: true
 *           example: "user9"
 *         avatarUrl:
 *           type: string
 *           nullable: true
 *           example: "https://i.ibb.co/pSJGX2H/person.png"
 *
 *     ChatReplyPreview:
 *       type: object
 *       nullable: true
 *       properties:
 *         id:
 *           type: string
 *           description: Replied-to message id
 *           example: "cmjmx0d360001mt2fbas66l6u"
 *         deleted:
 *           type: boolean
 *           description: True if replied-to message is deleted
 *           example: false
 *         content:
 *           type: string
 *           nullable: true
 *           description: Present only if replied-to message is NOT deleted (snippet)
 *           example: "سلام خوبی؟"
 *         nickname:
 *           type: string
 *           nullable: true
 *           description: Present only if replied-to message is NOT deleted
 *           example: "user4"
 *
 *     ChatMessage:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: "cmjmx1qos0003mt2fir0xmj5x"
 *         memberId:
 *           type: string
 *           example: "45d813cc-3a88-4834-9ad3-3a9d782448c2"
 *         content:
 *           type: string
 *           nullable: true
 *           description: Message text (null if deleted)
 *           example: "سلام خوبی؟"
 *         createdAt:
 *           type: string
 *           description: "YYYY-MM-DD HH:mm:ss"
 *           example: "2025-12-26 13:37:18"
 *         deleted:
 *           type: boolean
 *           description: True if message is deleted (soft delete). Note: deleted messages are NOT returned in list endpoints.
 *           example: false
 *         replyToId:
 *           type: string
 *           nullable: true
 *           description: Replied-to message id (null if not a reply)
 *           example: "cmjmx0d360001mt2fbas66l6u"
 *         sender:
 *           $ref: '#/components/schemas/ChatSender'
 *         replyTo:
 *           $ref: '#/components/schemas/ChatReplyPreview'
 *
 *     GetChatMessagesResponse:
 *       type: object
 *       properties:
 *         messages:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/ChatMessage'
 *         nextCursor:
 *           type: string
 *           nullable: true
 *           description: Use this as ?cursor=... to fetch older messages
 *           example: "cmjmx1qos0003mt2fir0xmj5x"
 *
 *     SendChatMessageRequest:
 *       type: object
 *       required: [content]
 *       properties:
 *         content:
 *           type: string
 *           example: "Hello everyone!"
 *         replyToId:
 *           type: string
 *           nullable: true
 *           description: If provided, message will be a reply to this message id (must belong to same chat)
 *           example: "cmjmx0d360001mt2fbas66l6u"
 *
 *     SendChatMessageResponse:
 *       type: object
 *       properties:
 *         message:
 *           $ref: '#/components/schemas/ChatMessage'
 *
 *     DeleteMessageResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *           example: "پیام با موفقیت حذف شد"
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *               example: "NOT_CHAT_MEMBER"
 *             message:
 *               type: string
 *               example: "You are not an active member of this chat."
 *
 *     # -----------------------------
 *     # Realtime (Socket.IO) schemas
 *     # -----------------------------
 *
 *     RealtimeJoinChatRequest:
 *       type: object
 *       required: [chatId]
 *       properties:
 *         chatId:
 *           type: string
 *           description: Chat id to join (server joins Socket.IO room chat:{chatId})
 *           example: "513a87d9-6749-4466-b877-162cc5ea7278"
 *
 *     RealtimeAck:
 *       type: object
 *       properties:
 *         ok:
 *           type: boolean
 *           example: true
 *         error:
 *           type: string
 *           nullable: true
 *           example: null
 *
 *     RealtimeNewMessageEvent:
 *       type: object
 *       properties:
 *         chatId:
 *           type: string
 *           example: "513a87d9-6749-4466-b877-162cc5ea7278"
 *         message:
 *           $ref: '#/components/schemas/ChatMessage'
 *
 *     RealtimeMessageDeletedEvent:
 *       type: object
 *       properties:
 *         chatId:
 *           type: string
 *           example: "513a87d9-6749-4466-b877-162cc5ea7278"
 *         messageId:
 *           type: string
 *           example: "cmjmx1qos0003mt2fir0xmj5x"
 */

/**
 * @openapi
 * # -------------------------------------------
 * # Realtime (Socket.IO) – Chat subscription
 * # -------------------------------------------
 *
 * # Base URL:
 * #   Socket.IO server runs on the same backend origin/port as REST:
 * #     http://localhost:3004
 * #   Default path:
 * #     /socket.io
 *
 * # Authentication:
 * #   Socket.IO connections MUST be authenticated using the same Access Token as REST.
 * #   The server accepts token either via:
 * #   - handshake auth payload: socket.handshake.auth.token
 * #   - OR Authorization header: "Bearer <token>" (useful for non-browser clients)
 *
 * # Room model:
 * #   Each chat has one Socket.IO room:
 * #     room name = "chat:{chatId}"
 * #
 * # Client emits:
 * #   - "chat:join"   (payload: RealtimeJoinChatRequest, ack: RealtimeAck)
 * #   - "chat:leave"  (payload: RealtimeJoinChatRequest, ack: RealtimeAck)
 * #
 * # Server broadcasts to room members:
 * #   - "chat:new_message"      (payload: RealtimeNewMessageEvent)
 * #   - "chat:message_deleted"  (payload: RealtimeMessageDeletedEvent)
 * #
 * # Important (Option 1 / Hybrid):
 * #   Messages are created/deleted via REST.
 * #   After REST writes to DB, server broadcasts realtime events to the room.
 */

/**
 * @openapi
 * /chat/{chatId}/messages:
 *   get:
 *     tags: [Chat]
 *     summary: List messages in a chat
 *     description: Returns newest-first messages with cursor pagination. Cursor must point to a non-deleted message.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat id
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 30
 *         description: Number of messages to return
 *       - in: query
 *         name: cursor
 *         required: false
 *         schema:
 *           type: string
 *         description: Message id cursor for fetching older messages (must exist and not be deleted)
 *     responses:
 *       200:
 *         description: Messages fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GetChatMessagesResponse'
 *       401:
 *         description: Unauthorized (missing/invalid token)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden (not an active member of the chat)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Chat not found or invalid cursor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *   post:
 *     tags: [Chat]
 *     summary: Send a message to a chat
 *     description: Creates a new message. If replyToId is provided, message becomes a reply. After creation, server broadcasts Socket.IO event "chat:new_message" to room "chat:{chatId}".
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendChatMessageRequest'
 *     responses:
 *       201:
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SendChatMessageResponse'
 *       400:
 *         description: Bad request (empty content, invalid replyToId, etc.)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden (not an active member)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Chat not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @openapi
 * /chat/{chatId}/messages/{messageId}:
 *   delete:
 *     tags: [Chat]
 *     summary: Delete a message (sender or host only)
 *     description: Soft-deletes a message by setting deletedAt and deletedByMemberId. After deletion, server broadcasts Socket.IO event "chat:message_deleted" to room "chat:{chatId}".
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Message deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DeleteMessageResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden (not sender/host or not active member)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Chat or message not found (or already deleted)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @openapi
 * /chat/messages/{messageId}/report:
 *   post:
 *     tags: [Chat]
 *     summary: Report a chat message
 *     description: Creates a report for a message (one report per reporter per message).
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema:
 *           type: string
 *         description: Message id to report
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *                 enum: [SPAM, ABUSE, HARASSMENT, HATE, SCAM, OTHER]
 *                 example: ABUSE
 *               details:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 500
 *                 example: "User is sending abusive messages."
 *     responses:
 *       201:
 *         description: Report created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 report:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     messageId:
 *                       type: string
 *                     reporterMemberId:
 *                       type: string
 *                     reason:
 *                       type: string
 *                     details:
 *                       type: string
 *                       nullable: true
 *                     status:
 *                       type: string
 *                       enum: [OPEN, REVIEWED, RESOLVED, REJECTED]
 *                     createdAt:
 *                       type: string
 *                       description: "YYYY-MM-DD HH:mm:ss"
 *       400:
 *         description: Bad request (invalid reason, reporting own message, etc.)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not an active member of the event)
 *       404:
 *         description: Message not found
 *       409:
 *         description: Already reported
 */

/**
 * @openapi
 * /chat/reports/export/session:
 *   post:
 *     tags: [Chat]
 *     summary: Create export session (sets httpOnly cookie)
 *     description: Internal-only. Requires x-internal-key header. Sets an export session cookie used for downloading XLSX.
 *     parameters:
 *       - in: header
 *         name: x-internal-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Internal export key
 *     responses:
 *       200:
 *         description: Session created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok:
 *                   type: boolean
 *                   example: true
 *                 expiresAt:
 *                   type: string
 *                   example: "2025-12-26T12:34:56.000Z"
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Server misconfiguration
 */

/**
 * @openapi
 * /chat/reports/export:
 *   get:
 *     tags: [Chat]
 *     summary: Export message reports (xlsx)
 *     description: Downloads XLSX. Requires export session cookie (created via /chat/reports/export/session).
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [OPEN, REVIEWED, RESOLVED, REJECTED]
 *       - in: query
 *         name: reason
 *         required: false
 *         schema:
 *           type: string
 *           enum: [SPAM, ABUSE, HARASSMENT, HATE, SCAM, OTHER]
 *       - in: query
 *         name: from
 *         required: false
 *         schema:
 *           type: string
 *           description: ISO datetime
 *       - in: query
 *         name: to
 *         required: false
 *         schema:
 *           type: string
 *           description: ISO datetime
 *     responses:
 *       200:
 *         description: XLSX file
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Missing/expired export session
 *       500:
 *         description: Server error
 */

// Routes
router.get("/:chatId/messages", requireAuth, controller.getMessages);
router.post("/:chatId/messages", requireAuth, controller.sendMessage);
router.delete("/:chatId/messages/:messageId", requireAuth, controller.deleteMessage);

router.post("/messages/:messageId/report", requireAuth, controller.reportMessage);

router.post("/reports/export/session", requireInternalKey, controller.createExportSession);
router.get("/reports/export", requireExportSession, controller.exportMessageReports);

module.exports = router;
