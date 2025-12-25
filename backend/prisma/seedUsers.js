const { PrismaClient, Gender } =  require("@prisma/client");
const {hashInput} = require('../src/utils/hashing.js')
const crypto = require('crypto')

const prisma = new PrismaClient();

const AVATAR = (i) => "https://i.ibb.co/pSJGX2H/person.png";

const FIRST_NAMES = [
  "علی", "محمد", "زهرا", "نرگس", "رضا", "فاطمه",
  "سارا", "مهدی", "نگین", "مریم", "پویا", "شایان"
];

const LAST_NAMES = [
  "احمدی", "کاظمی", "موسوی", "رضایی",
  "کریمی", "اسدی", "عباسی", "مرادی"
];

function randomGender() {
  return [Gender.MALE, Gender.FEMALE, Gender.OTHER][Math.floor(Math.random() * 3)];
}

function randomBirthdate() {
  const year = 1990 + Math.floor(Math.random() * 12); // 1990–2002
  const month = 1 + Math.floor(Math.random() * 12);
  const day = 1 + Math.floor(Math.random() * 28);
  return new Date(year, month - 1, day);
}

async function main() {
  console.log("🌱 Seeding Users...");

  const activities = await prisma.activity.findMany();

  for (let i = 0; i < 12; i++) {
    const email = `${crypto.randomBytes(6).toString("hex")}@test.com`;
    const phone = null;
    const passwordHash = hashInput("password");

    const user = await prisma.user.create({
      data: {
        email,
        phoneNumber: phone,
        passwordHash,
        profile: {
          create: {
            firstName: FIRST_NAMES[i],
            lastName: LAST_NAMES[i % LAST_NAMES.length],
            nickname: `user${i + 1}`,
            avatarUrl: AVATAR(i + 1),
            gender: randomGender(),
            birthdate: randomBirthdate(),
          }
        }
      }
    });

    // Assign 0–3 random favorite activities
    // const favCount = Math.floor(Math.random() * 4);
    // const randomFavs = activities.sort(() => Math.random() - 0.5).slice(0, favCount);

    // for (const a of randomFavs) {
    //   await prisma.favoriteActivity.create({
    //     data: {
    //       profileId: user.profile.id,
    //       activityId: a.id,
    //     }
    //   });
    // }
  }

  console.log("✅ Users seeded.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
