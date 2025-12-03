const { PrismaClient, ActivityType }  = require("@prisma/client");
const prisma = new PrismaClient();

const IMG = "https://picsum.photos/500/500";

// ACTIVITIES is now a list of dicts:
// key   = stable ID used as Activity.id
// value = [displayName, showcaseImageUrl]

const ACTIVITIES = {
  [ActivityType.SPORTS]: [
    { football: ["فوتبال", IMG] },
    { futsal: ["فوتسال", IMG] },
    { volleyball: ["والیبال", IMG] },
    { basketball: ["بسکتبال", IMG] },
    { badminton: ["بدمینتون", IMG] },
    { tennis: ["تنیس", IMG] },
    { pingpong: ["پینگ پنگ", IMG] },
    { running: ["دویدن / پیاده‌روی", IMG] },
    { hiking: ["کوهنوردی", IMG] },
    { cycling: ["دوچرخه‌سواری", IMG] },
    { swimming: ["شنا", IMG] },
    { crossfit: ["کراس‌فیت", IMG] },
    { gymnastics: ["ژیمناستیک", IMG] },
  ],

  [ActivityType.FUN]: [
    { coffee: ["کافی", IMG] },
    { cafe_hangout: ["کافه گردی", IMG] },
    { friendly_gathering: ["دورهمی دوستانه", IMG] },
    { park_walk: ["پیاده‌روی پارک", IMG] },
    { friendly_walk: ["پیاده‌روی دوستانه", IMG] },
    { cinema: ["سینما", IMG] },
    { restaurant: ["رستوران", IMG] },
    { mafia: ["بازی گروهی (مافیا)", IMG] },
    { picnic: ["پیک نیک", IMG] },
    { group_meal: ["ناهار/شام گروهی", IMG] },
  ],

  [ActivityType.INTELLECTUAL]: [
    { reading: ["کتابخوانی", IMG] },
    { group_study: ["مطالعه گروهی", IMG] },
    { chess: ["شطرنج", IMG] },
    { puzzles: ["پازل و بازی‌های فکری", IMG] },
    { study_planning: ["مطالعه و برنامه‌ریزی", IMG] },
    { discussion: ["مکالمه", IMG] },
  ],
};

async function main() {
  console.log("🌱 Seeding activities...");

  for (const [type, items] of Object.entries(ACTIVITIES)) {
    for (const dict of items) {
      const id = Object.keys(dict)[0];           // e.g. "football"
      const [name, showcaseImageUrl] = dict[id]; // ["فوتبال", IMG]

      await prisma.activity.upsert({
        where: { id },
        update: {
          name,
          showcaseImageUrl,
          type,
        },
        create: {
          id,
          name,
          showcaseImageUrl,
          type,
        },
      });
    }
  }

  console.log("✅ Activities seeded successfully.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
