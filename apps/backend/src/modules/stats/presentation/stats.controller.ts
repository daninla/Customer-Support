import { Controller, Get, Query } from '@nestjs/common';
import {
  ticketTrendQuerySchema,
  type AgentWorkloadListResponse,
  type RecentActivityEntryResponse,
  type StatsSummaryResponse,
  type TicketDistributionResponse,
  type TicketTrendQuery,
  type TicketTrendResponse,
} from '@support-desk/shared';
import { SignedInUser } from '../../../common/current-user.decorator.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { AllowRoles } from '../../../common/roles.decorator.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { GetStatsSummaryUseCase } from '../application/get-stats-summary.use-case.js';
import { GetTicketDistributionUseCase } from '../application/get-ticket-distribution.use-case.js';
import { GetTicketTrendUseCase } from '../application/get-ticket-trend.use-case.js';
import { ListAgentWorkloadUseCase } from '../application/list-agent-workload.use-case.js';
import { ListRecentActivityUseCase } from '../application/list-recent-activity.use-case.js';
import { toRecentActivityEntryResponse } from './recent-activity-response.mapper.js';

@Controller('stats')
export class StatsController {
  constructor(
    private readonly getStatsSummaryUseCase: GetStatsSummaryUseCase,
    private readonly getTicketTrendUseCase: GetTicketTrendUseCase,
    private readonly getTicketDistributionUseCase: GetTicketDistributionUseCase,
    private readonly listRecentActivityUseCase: ListRecentActivityUseCase,
    private readonly listAgentWorkloadUseCase: ListAgentWorkloadUseCase,
  ) {}

  @Get('summary')
  getSummary(@SignedInUser() currentUser: CurrentUser): Promise<StatsSummaryResponse> {
    return this.getStatsSummaryUseCase.execute(currentUser);
  }

  @Get('ticket-trend')
  getTicketTrend(
    @Query(new ZodValidationPipe(ticketTrendQuerySchema)) { days }: TicketTrendQuery,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketTrendResponse> {
    return this.getTicketTrendUseCase.execute(days, currentUser);
  }

  @Get('distribution')
  getDistribution(@SignedInUser() currentUser: CurrentUser): Promise<TicketDistributionResponse> {
    return this.getTicketDistributionUseCase.execute(currentUser);
  }

  @Get('recent-activity')
  async listRecentActivity(
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<RecentActivityEntryResponse[]> {
    const entries = await this.listRecentActivityUseCase.execute(currentUser);
    return entries.map(toRecentActivityEntryResponse);
  }

  @AllowRoles('ADMIN')
  @Get('agent-workload')
  listAgentWorkload(): Promise<AgentWorkloadListResponse> {
    return this.listAgentWorkloadUseCase.execute();
  }
}
