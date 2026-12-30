import { Inject, Injectable } from '@nestjs/common';
import type { TicketDistributionResponse } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { STATS_REPOSITORY, type StatsRepository } from '../domain/stats.repository.js';

@Injectable()
export class GetTicketDistributionUseCase {
  constructor(@Inject(STATS_REPOSITORY) private readonly statsRepository: StatsRepository) {}

  async execute(currentUser: CurrentUser): Promise<TicketDistributionResponse> {
    const [byStatus, byPriority] = await Promise.all([
      this.statsRepository.countByStatus(currentUser),
      this.statsRepository.countByPriority(currentUser),
    ]);
    return { byStatus, byPriority };
  }
}
