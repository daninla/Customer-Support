import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { RECENT_ACTIVITY_LENGTH, type RecentActivityEntry } from '../domain/recent-activity.js';
import { STATS_REPOSITORY, type StatsRepository } from '../domain/stats.repository.js';

@Injectable()
export class ListRecentActivityUseCase {
  constructor(@Inject(STATS_REPOSITORY) private readonly statsRepository: StatsRepository) {}

  execute(currentUser: CurrentUser): Promise<RecentActivityEntry[]> {
    return this.statsRepository.findRecentActivity(RECENT_ACTIVITY_LENGTH, currentUser);
  }
}
