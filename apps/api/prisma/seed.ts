/* Seeds reference data only. Never seeds real credentials. Run: npm run db:seed */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = [
  ['Historical', 'historical'],
  ['Nature', 'nature'],
  ['Religious', 'religious'],
  ['Cultural', 'cultural'],
  ['Lakes', 'lakes'],
  ['National parks', 'national-parks'],
] as const;

async function main() {
  for (const [name, slug] of categories) {
    await prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug } });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
