const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("DB time:", await prisma.$queryRaw`SELECT NOW()`);

  const createdUser = await prisma.user.create({
    data: {
      email: "test1@example.com",
      passwordHash: "fakehash123",   // required
      phoneNumber: "09120000000",    // optional
      lastLogin: new Date()          // optional
    }
  });

  console.log("Created user:", createdUser);

  const users = await prisma.user.findMany();
  console.log("Users:", users);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
