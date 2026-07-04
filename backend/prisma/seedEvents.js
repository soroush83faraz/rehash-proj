const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const EVENT_TITLES = [
  "قرار دوستانه",
  "پیاده‌روی صبحگاهی",
  "بازی گروهی",
  "کافه‌نشینی",
  "ورزش دسته‌جمعی",
  "مطالعه گروهی",
  "کوهنوردی سبک",
  "تمرین بدنسازی",
  "بسکتبال دوستانه",
  "فوتسال شبانه",
  "پیک‌نیک آخر هفته",
  "چالش دویدن",
  "گردهمایی کوتاه",
  "برنامه شام گروهی",
  "جلسه گفتگو و گپ"
];

function randomCoords() {
  const lat = 35.6 + Math.random() * 0.2; // Tehran area
  const lon = 51.3 + Math.random() * 0.2;
  return { lat, lon };
}

function randomFutureDate() {
  const now = new Date();
  const offsetHours = 24 + Math.ceil(Math.random() * 200);
  return new Date(now.getTime() + offsetHours * 3600 * 1000);
}

async function main() {
  console.log("🌱 Seeding Events...");

  const users = await prisma.user.findMany({ include: { profile: true } });
  const activities = await prisma.activity.findMany();

  for (let i = 0; i < 15; i++) {
    const host = users[Math.floor(Math.random() * users.length)];
    const activity = activities[Math.floor(Math.random() * activities.length)];
    const { lat, lon } = randomCoords();

    const maxParticipants = 5 + Math.floor(Math.random() * 11);

    // Events must carry an endTime (mirrors real create); pick a 1–4h duration.
    const startTime = randomFutureDate();
    const durationMinutes = 60 * (1 + Math.floor(Math.random() * 4));
    const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

    const event = await prisma.event.create({
      data: {
        hostId: host.id,
        activityId: activity.id,
        name: EVENT_TITLES[i],
        description: `توضیحات تستی برای رویداد شماره ${i + 1}`,
        startTime,
        endTime,
        maxParticipants,
      }
    });

    await prisma.$executeRawUnsafe(`
      UPDATE "Event"
      SET location = ST_SetSRID(
        ST_MakePoint(${lon}, ${lat}),
        4326
      )
      WHERE id = '${event.id}';
    `);

    await prisma.eventMember.create({
      data: {
        eventId: event.id,
        userId: host.id,
        role: "HOST",
        joinedAt: new Date(),
      }
    });

    await prisma.chat.create({
      data: { eventId: event.id }
    });

    const others = users.filter((u) => u.id !== host.id);

    const possibleSlots = maxParticipants - 1;
    const randomCount = Math.floor(Math.random() * possibleSlots);

    const shuffled = others.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, randomCount);

    for (const u of selected) {
      try {
        await prisma.eventMember.create({
          data: {
            eventId: event.id,
            userId: u.id,
            role: "PARTICIPANT",
            joinedAt: new Date(),
          }
        });
      } catch (e) {
        // ignore uniqueness collisions
      }
    }
  }

  console.log("✅ Events seeded with random participants.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());