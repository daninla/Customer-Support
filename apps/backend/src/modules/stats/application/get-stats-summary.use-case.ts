import { Inject, Injectable } from '@nestjs/common';
import type { StatsSummaryResponse } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { STATS_REPOSITORY, type StatsRepository } from '../domain/stats.repository.js';
import { summarizeTicketCounts } from '../domain/ticket-counts.js';

@Injectable()
export class GetStatsSummaryUseCase {
  constructor(@Inject(STATS_REPOSITORY) private readonly statsRepository: StatsRepository) {}

  async execute(currentUser: CurrentUser): Promise<StatsSummaryResponse> {
    const [countByStatus, unassignedActiveCount] = await Promise.all([
      this.statsRepository.countByStatus(currentUser),
      this.statsRepository.countUnassignedActive(currentUser),
    ]);
    return summarizeTicketCounts(countByStatus, unassignedActiveCount, currentUser.role);
  }
}
