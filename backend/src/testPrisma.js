import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.$queryRaw`SELECT NOW()`;
  console.log(result);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
