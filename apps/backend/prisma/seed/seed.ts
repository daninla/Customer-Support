import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import { PrismaClient } from '../../src/generated/client.js';
import { loadRootEnvironmentFile } from '../load-root-environment-file.js';
import { buildSeedDataset } from './build-seed-dataset.js';
import { DEMO_ACCOUNTS } from './demo-accounts.js';

const PASSWORD_HASH_COST = 10;

loadRootEnvironmentFile();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const dataset = buildSeedDataset(new Date());
const oldestTicketDate = dataset.tickets[0]!.createdAt;

const demoUsers = await Promise.all(
  DEMO_ACCOUNTS.map(async ({ password, ...account }) => ({
    ...account,
    passwordHash: await bcrypt.hash(password, PASSWORD_HASH_COST),
    createdAt: oldestTicketDate,
  })),
);

// Only the seeded records are replaced; users and tickets created in the application stay.
await prisma.$transaction(async (transaction) => {
  for (const user of demoUsers) {
    await transaction.user.upsert({ where: { id: user.id }, create: user, update: user });
  }

  // Comments and activity of these tickets go with them through the cascade.
  await transaction.ticket.deleteMany({
    where: { id: { in: dataset.tickets.map((ticket) => ticket.id) } },
  });
  await transaction.ticket.createMany({ data: dataset.tickets });
  await transaction.comment.createMany({ data: dataset.comments });
  await transaction.activityEntry.createMany({ data: dataset.activityEntries });

  // The seed chooses ticket numbers itself, so the sequence has to be moved past them.
  await transaction.$executeRaw`
    SELECT setval(pg_get_serial_sequence('"Ticket"', 'number'), (SELECT MAX("number") FROM "Ticket"))
  `;
});

await prisma.$disconnect();

console.log(
  `Seeded ${demoUsers.length} users, ${dataset.tickets.length} tickets, ` +
    `${dataset.comments.length} comments and ${dataset.activityEntries.length} activity entries.`,
);
