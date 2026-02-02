const {
  PrismaClient,
  MessageReportReason,
  MessageReportStatus,
} = require("@prisma/client");

const prisma = new PrismaClient();

const SAMPLE_MESSAGES = [
  "سلام 👋",
  "چه ساعتی شروع می‌کنیم؟",
  "من دیرتر می‌رسم",
  "لوکیشن همینه؟",
  "عالیه 👌",
  "اوکی، میام",
  "کسی ماشین داره؟",
  "هوا چطوره؟",
  "من رسیدم",
  "تا چند نفر دیگه میان؟",
  "ای جان چه لوکیشن نابی",
  "جدا وسطی خالی یکم سوبر نیست",
  "مرامتو عشقه سلطان",
  "فدات شم",
  "😂😂سروش ماشینو دم خونشون پارک کرده باز",
  "جدا کودتارو نیستم",

];

const REPORT_REASONS = Object.values(MessageReportReason);
const REPORT_STATUSES = Object.values(MessageReportStatus);

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function chance(p) {
  return Math.random() < p;
}

async function ensureChat(eventId) {
  const existing = await prisma.chat.findUnique({ where: { eventId } });
  if (existing) return existing;
  return prisma.chat.create({ data: { eventId } });
}

async function main() {
  const events = await prisma.event.findMany({ select: { id: true } });

  if (events.length === 0) {
    console.log("❌ No events found. Run seedEvents first.");
    return;
  }

  let totalMessages = 0;
  let totalReplies = 0;
  let totalSoftDeletes = 0;
  let totalReports = 0;

  for (const ev of events) {
    const chat = await ensureChat(ev.id);

    // Event members (Message.memberId references EventMember.id)
    const members = await prisma.eventMember.findMany({
      where: { eventId: ev.id },
      select: { id: true },
    });

    if (members.length === 0) continue;

    // 1) Create base messages
    const baseCount = randomInt(10, 30);
    const createdMessages = []; // keep { id, memberId, createdAt }

    for (let i = 0; i < baseCount; i++) {
      const msg = await prisma.message.create({
        data: {
          chatId: chat.id,
          memberId: randomItem(members).id,
          content: randomItem(SAMPLE_MESSAGES),
          createdAt: new Date(Date.now() - randomInt(0, 1000 * 60 * 60 * 24)),
        },
        select: { id: true, memberId: true, createdAt: true },
      });

      createdMessages.push(msg);
      totalMessages++;
    }

    // 2) Create reply messages (replyToId)
    // Replies must reference an existing message (same chat is safest)
    const replyCount = randomInt(3, 12);

    for (let i = 0; i < replyCount; i++) {
      const target = randomItem(createdMessages);
      const replyCreatedAt = new Date(
        Math.max(
          target.createdAt.getTime() + randomInt(1_000, 60_000),
          Date.now() - randomInt(0, 1000 * 60 * 60 * 24)
        )
      );

      const reply = await prisma.message.create({
        data: {
          chatId: chat.id,
          memberId: randomItem(members).id,
          content: `در پاسخ به پیام: ${randomItem(SAMPLE_MESSAGES)}`,
          replyToId: target.id,
          createdAt: replyCreatedAt,
        },
        select: { id: true, memberId: true, createdAt: true },
      });

      createdMessages.push(reply);
      totalMessages++;
      totalReplies++;
    }

    // 3) Soft delete some messages (deletedAt, deletedByMemberId)
    // We'll soft-delete ~10% to 25% of messages in this chat
    const deleteCount = Math.min(
      createdMessages.length,
      randomInt(
        Math.ceil(createdMessages.length * 0.1),
        Math.ceil(createdMessages.length * 0.25)
      )
    );

    // Pick random messages to delete (avoid deleting all)
    const shuffled = [...createdMessages].sort(() => Math.random() - 0.5);
    const toDelete = shuffled.slice(0, deleteCount);

    for (const m of toDelete) {
      // choose any member as deleter (can be same or different from sender)
      const deleter = randomItem(members).id;
      await prisma.message.update({
        where: { id: m.id },
        data: {
          deletedAt: new Date(
            Math.max(m.createdAt.getTime() + randomInt(2_000, 120_000), Date.now())
          ),
          deletedByMemberId: deleter,
        },
      });
      totalSoftDeletes++;
    }

    // 4) Add MessageReports for some messages
    // Respect @@unique([messageId, reporterMemberId])
    // Report ~10% to 20% of messages; for each message add 1-2 reporters max.
    const reportTargetsCount = Math.min(
      createdMessages.length,
      randomInt(
        Math.ceil(createdMessages.length * 0.1),
        Math.ceil(createdMessages.length * 0.2)
      )
    );

    const reportTargets = [...createdMessages]
      .sort(() => Math.random() - 0.5)
      .slice(0, reportTargetsCount);

    for (const msg of reportTargets) {
      const reportersPerMessage = Math.min(members.length, chance(0.3) ? 2 : 1);

      // pick distinct reporter ids
      const reporterIds = [...members]
        .sort(() => Math.random() - 0.5)
        .slice(0, reportersPerMessage)
        .map((x) => x.id);

      for (const reporterMemberId of reporterIds) {
        // create report; ignore if duplicates (shouldn't happen but safe)
        try {
          await prisma.messageReport.create({
            data: {
              messageId: msg.id,
              reporterMemberId,
              reason: randomItem(REPORT_REASONS),
              details: chance(0.5) ? "گزارش تستی برای seed" : null,
              status: chance(0.2)
                ? MessageReportStatus.REVIEWED
                : MessageReportStatus.OPEN,
              // resolvedAt intentionally left null unless RESOLVED etc.
            },
          });
          totalReports++;
        } catch (e) {
          // If unique constraint hits by any chance, skip
        }
      }
    }
  }

  console.log(
    `✅ Seeded messages: ${totalMessages} (replies: ${totalReplies}, soft-deleted: ${totalSoftDeletes}, reports: ${totalReports})`
  );
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
