// src/modules/chat/chat.service.js
//
// Updated per your requirements:
// - Chat users are shown using ONLY nickname (plus avatar if you want)
// - reply preview contains ONLY:
//    - repliedToMessageId
//    - repliedToMessageSnippet (first N chars)
//    - repliedToMessageDeletedAt (optional, helpful for UI)
// - No profile object in reply preview
//
// Endpoints you’ll map to these:
// - GET  /chat/:chatId/messages
// - POST /chat/:chatId/messages  (or /chat/:chatId/sendMessage if you prefer)
const prisma = require("../../config/prisma");
const { computeEventState } = require("../event/event.utils.js");
const { slidingWindowLimit } = require("../../utils/rateLimiter");

const MAX_MESSAGE_LEN = 2000;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
// Chat send flood protection (per user, per chat) — env-configurable.
const CHAT_SEND_MAX = Number(process.env.CHAT_SEND_MAX || 10);
const CHAT_SEND_WINDOW = Number(process.env.CHAT_SEND_WINDOW_SEC || 10);

// Reply preview snippet length
const REPLY_SNIPPET_LEN = 80;

function formatDateTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  const iso = d.toISOString();              // 2025-12-24T12:01:48.042Z
  return iso.slice(0, 19).replace("T", " "); // 2025-12-24 12:01:48
}

function cleanContent(content) {
  if (typeof content !== "string") {
    throw { status: 400, code: "INVALID_CONTENT", message: "content must be a string." };
  }
  const text = content.trim();
  if (!text) {
    throw { status: 400, code: "EMPTY_MESSAGE", message: "Message content cannot be empty." };
  }
  if (text.length > MAX_MESSAGE_LEN) {
    throw { status: 400, code: "MESSAGE_TOO_LONG", message: `Message too long (max ${MAX_MESSAGE_LEN}).` };
  }
  return text;
}

function parseLimit(raw) {
  if (raw == null) return DEFAULT_LIMIT;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    throw { status: 400, code: "INVALID_LIMIT", message: "limit must be a positive number." };
  }
  return Math.min(n, MAX_LIMIT);
}

function makeSnippet(text) {
  if (typeof text !== "string") return "";
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (trimmed.length <= REPLY_SNIPPET_LEN) return trimmed;
  return trimmed.slice(0, REPLY_SNIPPET_LEN);
}

async function requireChat(chatId) {
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    select: { id: true, eventId: true },
  });

  if (!chat) {
    throw { status: 404, code: "CHAT_NOT_FOUND", message: "Chat not found." };
  }
  return chat;
}

async function requireActiveMember({ userId, eventId }) {
  const member = await prisma.eventMember.findFirst({
    where: {
      eventId,
      userId,
      state: "ACTIVE",
    },
    select: { id: true, role: true , state:true},
  });

  if (!member) {
    throw { status: 403, code: "NOT_CHAT_MEMBER", message: "شما عضو این رویداد نیستید" };
  }
  return member;
}

// DTO: sender only shows nickname (and avatar if needed)
function toMessageDTO(m, currentUserId) {
  const senderProfile = m.member?.user?.profile;

  return {
    id: m.id,
    memberId: m.memberId,
    content: m.content,
    createdAt: formatDateTime(m.createdAt),

    isMine: m.member?.userId === currentUserId, // ✅ best

    replyToId: m.replyToId ?? null,

    sender: {
      profileId: senderProfile?.id ?? null,
      nickname: senderProfile?.nickname ?? null,
      avatarUrl: senderProfile?.avatarUrl ?? null,
    },

    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          deleted: Boolean(m.replyTo.deletedAt),
          ...(m.replyTo.deletedAt
            ? {}
            : {
                content: makeSnippet(m.replyTo.content),
                nickname: m.replyTo?.member?.user?.profile?.nickname ?? null,
              }),
        }
      : null,
  };
}


async function requireMessages(chatId, cursor, limit) {
  const messages = await prisma.message.findMany({
    where: { chatId , deletedAt:null},
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: {
      member: {
        select: {
          userId: true,
          user: { select: { profile: true } }, // for sender nickname/avatar
        },
      },
      replyTo: {
        select: {
          id: true,
          content: true,
          deletedAt: true,
          member: {
            select: {
              user: { select: { profile: true } },
            },
          },
        },
      },
    },
  });

  return messages
}

async function checkCursor({ cursorId, chatId }) {
  if (!cursorId) return;

  const exists = await prisma.message.findFirst({
    where: { id: cursorId, chatId, deletedAt: null },
    select: { id: true },
  });

  if (!exists) {
    throw {
      status: 404,
      code: "INVALID_CURSOR",
      message: "cursor is not found or is pointing to a deleted message",
    };
  }
}

/**
 * GET /chat/:chatId/messages?limit=30&cursor=<messageId>
 * Newest-first cursor pagination.
 */
exports.getMessages = async ({ userId, chatId, query }) => {
  const chat = await requireChat(chatId);
  await requireActiveMember({ userId, eventId: chat.eventId });

  const limit = parseLimit(query?.limit);
  const cursor = query?.cursor ? String(query.cursor) : null;

  await checkCursor({ cursorId: cursor, chatId: chat.id });
  
  const messages = await requireMessages(chat.id, cursor, limit)

  const hasMore = messages.length > limit;
  const slice = hasMore ? messages.slice(0, limit) : messages;
  const nextCursor = hasMore ? slice[slice.length - 1].id : null;

  return {
    messages: slice.map(m => toMessageDTO(m, userId)),
    nextCursor,
  };
};

/**
 * POST /chat/:chatId/messages
 * body: { content: string, replyToId?: string }
 */
module.exports.sendMessage = async ({ userId, chatId, body }) => {
  const chat = await requireChat(chatId);
  const member = await requireActiveMember({ userId, eventId: chat.eventId });

  // Flood protection: cap messages per user per chat (throws 429 LIMIT_EXCEEDED).
  await slidingWindowLimit(`chat:send:${chat.id}:${userId}`, CHAT_SEND_MAX, CHAT_SEND_WINDOW);

  // Once the event has ended, the chat is read-only — history stays visible via
  // getMessages, but no new messages can be posted.
  const event = await prisma.event.findUnique({
    where: { id: chat.eventId },
    select: { startTime: true, endTime: true, hasEnded: true },
  });
  if (event && computeEventState(event) === "ENDED") {
    throw { status: 400, code: "EVENT_ENDED", message: "رویداد پایان یافته و امکان ارسال پیام نیست" };
  }

  const content = cleanContent(body?.content);
  const replyToId = body?.replyToId ? String(body.replyToId) : null;

  if (replyToId) {
    const target = await prisma.message.findFirst({
      where: { id: replyToId, chatId: chat.id },
      select: { id: true },
    });

    if (!target) {
      throw {
        status: 400,
        code: "INVALID_REPLY_TO",
        message: "replyToId is invalid or does not belong to this chat.",
      };
    }
  }

  const created = await prisma.message.create({
    data: {
      chatId: chat.id,
      memberId: member.id,
      content,
      replyToId,
    },
    include: {
      member: {
        select: {
          user: { select: { profile: true } }, // sender nickname/avatar
        },
      },
      replyTo: {
        select: {
          id: true,
          content: true,
          deletedAt: true,
        },
      },
    },
  });

  return { message: toMessageDTO(created, userId) };
};

/**
 * POST /chat/messages/:messageId/report
 * body: { reason: MessageReportReason, details?: string }
 */

// Report validation
const ALLOWED_REPORT_REASONS = new Set([
  "SPAM",
  "ABUSE",
  "HARASSMENT",
  "HATE",
  "SCAM",
  "OTHER",
]);

const MAX_REPORT_DETAILS_LEN = 500;

function cleanReportReason(reason) {
  if (typeof reason !== "string") {
    throw { status: 400, code: "INVALID_REASON", message: "reason must be a string." };
  }

  const r = reason.trim().toUpperCase();

  if (!ALLOWED_REPORT_REASONS.has(r)) {
    throw {
      status: 400,
      code: "INVALID_REASON",
      message: "Invalid report reason. Allowed: SPAM, ABUSE, HARASSMENT, HATE, SCAM, OTHER.",
    };
  }

  return r;
}

function cleanReportDetails(details) {
  if (details == null) return null;

  if (typeof details !== "string") {
    throw { status: 400, code: "INVALID_DETAILS", message: "details must be a string." };
  }

  const d = details.trim();
  if (!d) return null;

  if (d.length > MAX_REPORT_DETAILS_LEN) {
    throw {
      status: 400,
      code: "DETAILS_TOO_LONG",
      message: `details too long (max ${MAX_REPORT_DETAILS_LEN}).`,
    };
  }

  return d;
}


exports.reportMessage = async ({ userId, messageId, body }) => {
  if (!body || typeof body !== "object") {
    throw { status: 400, code: "INVALID_BODY", message: "Request body must be a JSON object." };
  }

  const reason = cleanReportReason(body.reason);
  const details = cleanReportDetails(body.details);

  const msg = await prisma.message.findUnique({
    where: { id: String(messageId) },
    select: {
      id: true,
      memberId: true,
      chat: { select: { eventId: true } },
    },
  });

  if (!msg) {
    throw { status: 404, code: "MESSAGE_NOT_FOUND", message: "Message not found." };
  }

  const reporter = await requireActiveMember({ userId, eventId: msg.chat.eventId });

  if (reporter.id === msg.memberId) {
    throw {
      status: 400,
      code: "CANNOT_REPORT_OWN_MESSAGE",
      message: "You cannot report your own message.",
    };
  }

  try {
    const created = await prisma.messageReport.create({
      data: {
        messageId: msg.id,
        reporterMemberId: reporter.id,
        reason,
        details,
      },
      select: {
        id: true,
        messageId: true,
        reporterMemberId: true,
        reason: true,
        details: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      report: {
        ...created,
        createdAt: formatDateTime(created.createdAt),
      },
    };
  } catch (e) {
    if (e && typeof e === "object" && e.code === "P2002") {
      throw { status: 409, code: "ALREADY_REPORTED", message: "You have already reported this message." };
    }
    throw e;
  }
};



async function requireMessage (messageId, chatId) {
  const message = await prisma.message.findFirst({
    where : {
      id : messageId,
      chatId,
      deletedAt : null
    }, select : {
      memberId : true
    }
  })

  if (!message) throw { status: 404, code: "MESSAGE_NOT_FOUND", message: "message not found or already deleted" };

  return message
}

module.exports.deleteMessage = async ({userId, chatId, messageId}) => {
  const chat = await requireChat(chatId);
  const member = await requireActiveMember({userId, eventId: chat.eventId});
  const message = await requireMessage(messageId, chatId)

  const canDelete = member.role === "HOST" || member.id === message.memberId;
  if (!canDelete) throw {status: 403, code: "CANNOT_DELETE", message: "شما اجازه حذف این پیام را ندارید"}

  const deleted = await prisma.message.update({
    where : {
      id: messageId
    },
    data: {
      deletedAt: new Date(),
      deletedByMemberId : member.id,
    }
  })

  return {message: "پیام با موفقیت حذف شد"}
}

module.exports.assertCanJoinChat = async ({ userId, chatId }) => {
  const chat = await requireChat(chatId);
  await requireActiveMember({ userId, eventId: chat.eventId });
  return true;
};