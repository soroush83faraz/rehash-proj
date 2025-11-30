import { PrismaClient, ActivityType } from "@prisma/client";
const prisma = new PrismaClient();

const ACTIVITIES = {
  [ActivityType.SPORTS]: [
    "Football",
    "Futsal",
    "Volleyball",
    "Basketball",
    "Badminton",
    "Tennis",
    "Ping Pong",
    "Running / Walking",
    "Hiking",
    "Cycling",
    "Swimming",
    "CrossFit",
    "Gymnastics",
  ],
  [ActivityType.FUN]: [
    "Coffee",
    "Cafe Hangout",
    "Friendly Gathering",
    "Park Walk",
    "Friendly Walk",
    "Cinema",
    "Restaurant",
    "Group Games (Mafia)",
    "Picnic",
    "Group Dinner/Lunch",
  ],
  [ActivityType.INTELLECTUAL]: [
    "Reading",
    "Group Study",
    "Chess",
    "Puzzles & Brain Games",
    "Study & Planning",
    "Cowork Session",
    "Discussion Group",
  ],
};

async function main() {
  console.log("🌱 Seeding activities...");

  for (const [type, names] of Object.entries(ACTIVITIES)) {
    for (const name of names) {
      await prisma.activity.upsert({
        where: { name },
        update: {},
        create: {
          name,
          type,
        },
      });
    }
  }

  console.log("✅ Activities seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
