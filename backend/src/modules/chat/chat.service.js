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
const ExcelJS = require("exceljs");

const MAX_MESSAGE_LEN = 2000;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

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
exports.reportMessage = async ({ userId, messageId, body }) => {
  const reason = cleanReportReason(body?.reason);
  const details = cleanReportDetails(body?.details);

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
    throw { status: 400, code: "CANNOT_REPORT_OWN_MESSAGE", message: "You cannot report your own message." };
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

function isoToString(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return dt.toISOString().slice(0, 19).replace("T", " ");
}

exports.buildMessageReportsXlsx = async ({ filters }) => {
  const where = {};

  if (filters?.status) where.status = String(filters.status).toUpperCase();
  if (filters?.reason) where.reason = String(filters.reason).toUpperCase();

  if (filters?.from || filters?.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = new Date(filters.from);
    if (filters.to) where.createdAt.lte = new Date(filters.to);
  }

  const reports = await prisma.messageReport.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      message: {
        select: {
          id: true,
          content: true,
          createdAt: true,
          deletedAt: true,
          chat: { select: { id: true, eventId: true } },
          member: {
            select: {
              id: true,
              userId: true,
              user: { select: { profile: true } },
            },
          },
        },
      },
      reporterMember: {
        select: {
          id: true,
          userId: true,
          user: { select: { profile: true } },
        },
      },
    },
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("message_reports");

  ws.columns = [
    { header: "reportId", key: "reportId", width: 28 },
    { header: "status", key: "status", width: 12 },
    { header: "reason", key: "reason", width: 14 },
    { header: "details", key: "details", width: 40 },
    { header: "reportedAt", key: "reportedAt", width: 20 },

    { header: "messageId", key: "messageId", width: 28 },
    { header: "messageCreatedAt", key: "messageCreatedAt", width: 20 },
    { header: "messageDeleted", key: "messageDeleted", width: 14 },
    { header: "messageContent", key: "messageContent", width: 60 },

    { header: "chatId", key: "chatId", width: 28 },
    { header: "eventId", key: "eventId", width: 28 },

    { header: "senderUserId", key: "senderUserId", width: 28 },
    { header: "senderNickname", key: "senderNickname", width: 18 },

    { header: "reporterUserId", key: "reporterUserId", width: 28 },
    { header: "reporterNickname", key: "reporterNickname", width: 18 },
  ];

  ws.getRow(1).font = { bold: true };

  for (const r of reports) {
    const msg = r.message;
    const senderProfile = msg?.member?.user?.profile;
    const reporterProfile = r.reporterMember?.user?.profile;

    ws.addRow({
      reportId: r.id,
      status: r.status,
      reason: r.reason,
      details: r.details || "",
      reportedAt: isoToString(r.createdAt),

      messageId: msg?.id || "",
      messageCreatedAt: msg?.createdAt ? isoToString(msg.createdAt) : "",
      messageDeleted: msg?.deletedAt ? "YES" : "NO",
      messageContent: msg?.deletedAt ? "" : (msg?.content || ""),

      chatId: msg?.chat?.id || "",
      eventId: msg?.chat?.eventId || "",

      senderUserId: msg?.member?.userId || "",
      senderNickname: senderProfile?.nickname || "",

      reporterUserId: r.reporterMember?.userId || "",
      reporterNickname: reporterProfile?.nickname || "",
    });
  }

  return { workbook: wb, count: reports.length };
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