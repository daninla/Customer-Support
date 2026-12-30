import { useQuery } from '@tanstack/react-query';
import type {
  AgentWorkloadListResponse,
  RecentActivityEntryResponse,
  StatsSummaryResponse,
  TicketDistributionResponse,
  TicketTrendResponse,
} from '@support-desk/shared';
import { request } from './api.service';

export const statsKeys = {
  all: ['stats'] as const,
  summary: () => [...statsKeys.all, 'summary'] as const,
  ticketTrend: () => [...statsKeys.all, 'ticket-trend'] as const,
  distribution: () => [...statsKeys.all, 'distribution'] as const,
  recentActivity: () => [...statsKeys.all, 'recent-activity'] as const,
  agentWorkload: () => [...statsKeys.all, 'agent-workload'] as const,
};

function useStatistic<Statistic>(queryKey: readonly string[], url: string) {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => request<Statistic>({ url, signal }),
  });
}

export function useStatsSummary() {
  return useStatistic<StatsSummaryResponse>(statsKeys.summary(), '/stats/summary');
}

export function useTicketTrend() {
  return useStatistic<TicketTrendResponse>(statsKeys.ticketTrend(), '/stats/ticket-trend');
}

export function useTicketDistribution() {
  return useStatistic<TicketDistributionResponse>(statsKeys.distribution(), '/stats/distribution');
}

export function useRecentActivity() {
  return useStatistic<RecentActivityEntryResponse[]>(
    statsKeys.recentActivity(),
    '/stats/recent-activity',
  );
}

/** Admins only: the API refuses agents. */
export function useAgentWorkload() {
  return useStatistic<AgentWorkloadListResponse>(
    statsKeys.agentWorkload(),
    '/stats/agent-workload',
  );
}
