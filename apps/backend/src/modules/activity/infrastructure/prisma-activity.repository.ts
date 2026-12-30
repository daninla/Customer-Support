import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service.js';
import type { ActivityEntry } from '../domain/activity-entry.js';
import type { ActivityRepository } from '../domain/activity.repository.js';

@Injectable()
export class PrismaActivityRepository implements ActivityRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAllOfTicket(ticketId: string): Promise<ActivityEntry[]> {
    return this.prisma.activityEntry.findMany({
      where: { ticketId },
      select: {
        id: true,
        type: true,
        previousValue: true,
        newValue: true,
        actor: { select: { id: true, name: true } },
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }
}
