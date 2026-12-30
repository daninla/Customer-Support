import { Inject, Injectable } from '@nestjs/common';
import type { AgentWorkloadListResponse } from '@support-desk/shared';
import { STATS_REPOSITORY, type StatsRepository } from '../domain/stats.repository.js';

@Injectable()
export class ListAgentWorkloadUseCase {
  constructor(@Inject(STATS_REPOSITORY) private readonly statsRepository: StatsRepository) {}

  execute(): Promise<AgentWorkloadListResponse> {
    return this.statsRepository.findAgentWorkload();
  }
}
