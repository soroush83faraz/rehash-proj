const prisma = require("../../config/prisma");
const ExcelJS = require("exceljs");

// Hard cap on rows loaded into memory for a single export. Beyond this the
// caller must narrow the filters (prevents unbounded memory / OOM).
const MAX_EXPORT_ROWS = Number(process.env.MAX_EXPORT_ROWS || 5000);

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
    take: MAX_EXPORT_ROWS + 1, // +1 to detect "too large"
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

  if (reports.length > MAX_EXPORT_ROWS) {
    throw {
      status: 400,
      code: "EXPORT_TOO_LARGE",
      message: `Export exceeds ${MAX_EXPORT_ROWS} rows; narrow the filters (status/reason/date range).`,
    };
  }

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