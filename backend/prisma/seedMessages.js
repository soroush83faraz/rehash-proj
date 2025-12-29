const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const SAMPLE_MESSAGES = [
  'سلام 👋',
  'چه ساعتی شروع می‌کنیم؟',
  'من دیرتر می‌رسم',
  'لوکیشن همینه؟',
  'عالیه 👌',
  'اوکی، میام',
  'کسی ماشین داره؟',
  'هوا چطوره؟',
  'من رسیدم',
  'تا چند نفر دیگه میان؟',
];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function ensureChat(eventId) {
  const existing = await prisma.chat.findUnique({ where: { eventId } });
  if (existing) return existing;
  return prisma.chat.create({ data: { eventId } });
}

async function main() {
  const events = await prisma.event.findMany({
    select: { id: true },
  });

  if (events.length === 0) {
    console.log('❌ No events found. Run seedEvents first.');
    return;
  }

  let total = 0;

  for (const ev of events) {
    const chat = await ensureChat(ev.id);

    // تمام memberهای این ایونت (همان چیزی که Message.memberId به آن اشاره می‌کند)
    const members = await prisma.eventMember.findMany({
      where: { eventId: ev.id },
      select: { id: true },
    });

    if (members.length === 0) continue;

    const count = randomInt(8, 25);

    for (let i = 0; i < count; i++) {
      await prisma.message.create({
        data: {
          chatId: chat.id,
          memberId: randomItem(members).id,
          content: randomItem(SAMPLE_MESSAGES),
          createdAt: new Date(Date.now() - randomInt(0, 1000 * 60 * 60 * 24)),
        },
      });
      total++;
    }
  }

  console.log(`✅ ${total} messages seeded.`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
