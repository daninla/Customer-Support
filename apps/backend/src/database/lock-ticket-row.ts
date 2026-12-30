import type { Prisma } from '../generated/client.js';

/** Makes every other change to this ticket wait until the transaction ends. */
export async function lockTicketRow(
  transaction: Prisma.TransactionClient,
  ticketId: string,
): Promise<void> {
  await transaction.$queryRaw`SELECT "id" FROM "Ticket" WHERE "id" = ${ticketId}::uuid FOR UPDATE`;
}
