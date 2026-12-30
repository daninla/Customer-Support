import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { GetStatsSummaryUseCase } from './application/get-stats-summary.use-case.js';
import { GetTicketDistributionUseCase } from './application/get-ticket-distribution.use-case.js';
import { GetTicketTrendUseCase } from './application/get-ticket-trend.use-case.js';
import { ListAgentWorkloadUseCase } from './application/list-agent-workload.use-case.js';
import { ListRecentActivityUseCase } from './application/list-recent-activity.use-case.js';
import { STATS_REPOSITORY } from './domain/stats.repository.js';
import { PrismaStatsRepository } from './infrastructure/prisma-stats.repository.js';
import { StatsController } from './presentation/stats.controller.js';

@Module({
  imports: [DatabaseModule],
  controllers: [StatsController],
  providers: [
    GetStatsSummaryUseCase,
    GetTicketTrendUseCase,
    GetTicketDistributionUseCase,
    ListRecentActivityUseCase,
    ListAgentWorkloadUseCase,
    { provide: STATS_REPOSITORY, useClass: PrismaStatsRepository },
  ],
})
export class StatsModule {}
