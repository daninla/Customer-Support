import { Inject, Injectable } from '@nestjs/common';
import type { TicketTrendResponse } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { STATS_REPOSITORY, type StatsRepository } from '../domain/stats.repository.js';
import { buildTicketTrend, getFirstDayOfTrend } from '../domain/ticket-trend.js';

@Injectable()
export class GetTicketTrendUseCase {
  constructor(@Inject(STATS_REPOSITORY) private readonly statsRepository: StatsRepository) {}

  async execute(lengthInDays: number, currentUser: CurrentUser): Promise<TicketTrendResponse> {
    const now = new Date();
    const firstDay = getFirstDayOfTrend(lengthInDays, now);
    const [createdAtMoments, resolvedAtMoments] = await Promise.all([
      this.statsRepository.findCreationMomentsSince(firstDay, currentUser),
      this.statsRepository.findLatestResolutionMomentsSince(firstDay, currentUser),
    ]);
    return buildTicketTrend({ createdAtMoments, resolvedAtMoments, lengthInDays, now });
  }
}
