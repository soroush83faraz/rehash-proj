// src/modules/chat/chat.routes.js

const router = require("express").Router();
const { requireAuth } = require("../../middleware/auth.middleware.js");
const controller = require("./chat.controller.js");

/**
 * @openapi
 * tags:
 *   - name: Chat
 *     description: Chat messages (list + send)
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
 *           example: "mike_92"
 *         avatarUrl:
 *           type: string
 *           nullable: true
 *           example: "https://cdn.example.com/avatars/u_123.png"
 *
 *     ChatReplyPreview:
 *       type: object
 *       nullable: true
 *       properties:
 *         id:
 *           type: string
 *           description: Replied-to message id
 *           example: "msg_abc123"
 *         snippet:
 *           type: string
 *           nullable: true
 *           description: First N characters of replied-to message content (null if replied-to message is deleted)
 *           example: "Hey, are we meeting at 7?"
 *         deletedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           example: null
 *
 *     ChatMessage:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: "msg_def456"
 *         chatId:
 *           type: string
 *           example: "chat_001"
 *         memberId:
 *           type: string
 *           example: "mem_001"
 *         content:
 *           type: string
 *           nullable: true
 *           description: Message text (null if deleted)
 *           example: "Hello everyone!"
 *         createdAt:
 *           type: string
 *           format: date-time
 *           example: "2026-05-04T19:30:00.000Z"
 *         deletedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           example: null
 *         replyToId:
 *           type: string
 *           nullable: true
 *           description: Replied-to message id (null if not a reply)
 *           example: "msg_abc123"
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
 *           example: "msg_def456"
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
 *           example: "msg_abc123"
 *
 *     SendChatMessageResponse:
 *       type: object
 *       properties:
 *         message:
 *           $ref: '#/components/schemas/ChatMessage'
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
 */

/**
 * @openapi
 * /chat/{chatId}/messages:
 *   get:
 *     tags: [Chat]
 *     summary: List messages in a chat
 *     description: Returns newest-first messages with cursor pagination.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat id
 *         example: "chat_001"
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
 *         description: Message id cursor for fetching older messages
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
 *         description: Chat not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *   post:
 *     tags: [Chat]
 *     summary: Send a message to a chat
 *     description: Creates a new message. If replyToId is provided, message becomes a reply.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema:
 *           type: string
 *         description: Chat id
 *         example: "chat_001"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendChatMessageRequest'
 *           examples:
 *             normal:
 *               value:
 *                 content: "Hello everyone!"
 *             reply:
 *               value:
 *                 content: "Sounds good!"
 *                 replyToId: "msg_abc123"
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
 *         description: Chat not found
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
 *         description: Forbidden (not an active member of the chat's event)
 *       404:
 *         description: Message not found
 *       409:
 *         description: Already reported
 */

// Routes
router.get("/:chatId/messages", requireAuth, controller.getMessages);
router.post("/:chatId/messages", requireAuth, controller.sendMessage);
router.post("/messages/:messageId/report", requireAuth, controller.reportMessage);
module.exports = router;
