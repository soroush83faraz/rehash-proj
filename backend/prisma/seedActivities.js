const { PrismaClient, ActivityType } = require("@prisma/client");
const prisma = new PrismaClient();

// Each activity has a showcase card at frontend/public/showcase/<id>.webp, served
// from the frontend origin (the browser uses showcaseImageUrl verbatim).
const showcase = (id) => `/showcase/${id}.webp`;

// key = stable Activity.id (also the showcase filename) · value = display name
const ACTIVITIES = {
  [ActivityType.SPORTS]: {
    football: "فوتبال",
    futsal: "فوتسال",
    volleyball: "والیبال",
    basketball: "بسکتبال",
    badminton: "بدمینتون",
    tennis: "تنیس",
    pingpong: "پینگ پنگ",
    running: "دویدن",
    hiking: "کوهنوردی",
    cycling: "دوچرخه‌سواری",
    swimming: "شنا",
    crossfit: "کراس‌فیت",
    gymnastics: "ژیمناستیک",
  },
  [ActivityType.FUN]: {
    cafe_hangout: "کافه گردی",
    camping: "کمپینگ",
    cinema: "سینما",
    gathering: "دورهمی",
    mafia: "مافیا",
    picnic: "پیک نیک",
    stroll: "پیاده‌روی",
  },
  [ActivityType.INTELLECTUAL]: {
    reading: "کتابخوانی",
    group_study: "مطالعه گروهی",
    chess: "شطرنج",
    discussion: "مکالمه",
    board_game: "بازی رومیزی",
  },
};

// Activities retired in the redesign → where any existing events/favorites should
// move before the old row is deleted. null = no replacement (safe to delete only
// when nothing references it). FK has no cascade, so refs must be reassigned first.
const RETIRED = {
  coffee: "cafe_hangout",
  friendly_gathering: "gathering",
  park_walk: "stroll",
  friendly_walk: "stroll",
  puzzles: "board_game",
  restaurant: null,
  group_meal: null,
  study_planning: null,
};

async function main() {
  console.log("🌱 Seeding activities...");

  // 1) upsert the canonical catalog
  for (const [type, items] of Object.entries(ACTIVITIES)) {
    for (const [id, name] of Object.entries(items)) {
      await prisma.activity.upsert({
        where: { id },
        update: { name, type, showcaseImageUrl: showcase(id) },
        create: { id, name, type, showcaseImageUrl: showcase(id) },
      });
    }
  }

  // 2) reconcile: reassign refs off retired activities, then delete them
  for (const [oldId, replacementId] of Object.entries(RETIRED)) {
    const existing = await prisma.activity.findUnique({
      where: { id: oldId },
      select: { _count: { select: { events: true, favorites: true } } },
    });
    if (!existing) continue;

    const refs = existing._count.events + existing._count.favorites;
    if (refs > 0) {
      if (!replacementId) {
        console.warn(`⚠️  ${oldId} has ${refs} ref(s) but no replacement — skipping delete`);
        continue;
      }
      await prisma.event.updateMany({
        where: { activityId: oldId },
        data: { activityId: replacementId },
      });
      // favorites carry a unique (profileId, activityId): move those that won't
      // collide, drop the ones that would
      const favs = await prisma.favoriteActivity.findMany({ where: { activityId: oldId } });
      for (const f of favs) {
        const clash = await prisma.favoriteActivity.findUnique({
          where: { profileId_activityId: { profileId: f.profileId, activityId: replacementId } },
        });
        if (clash) await prisma.favoriteActivity.delete({ where: { id: f.id } });
        else await prisma.favoriteActivity.update({ where: { id: f.id }, data: { activityId: replacementId } });
      }
      console.log(`↪︎  moved ${refs} ref(s): ${oldId} → ${replacementId}`);
    }
    await prisma.activity.delete({ where: { id: oldId } });
    console.log(`🗑️  removed ${oldId}`);
  }

  console.log("✅ Activities seeded & reconciled.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
