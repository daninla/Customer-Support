import { TicketDistributionChart } from '@/entities/ticket/TicketDistributionChart';
import { TicketTrendChart } from '@/entities/ticket/TicketTrendChart';
import { useTicketDistribution, useTicketTrend } from '@/services/stats.service';
import { LoadedSection } from '@/shared/ui/LoadedSection';
import { DashboardSection } from './DashboardSection';

/** The trend, wide, with the two distributions beside it. */
export function TicketCharts() {
  const trend = useTicketTrend();
  const distribution = useTicketDistribution();

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-3">
      <div className="min-w-0 @4xl:col-span-2">
        <DashboardSection title="Created and resolved, last 30 days">
          <LoadedSection name="trend" query={trend} skeletonClassName="h-64">
            {(days) => <TicketTrendChart days={days} />}
          </LoadedSection>
        </DashboardSection>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <LoadedSection name="distribution" query={distribution} skeletonClassName="h-80">
          {({ byStatus, byPriority }) => (
            <>
              <DashboardSection title="By status">
                <TicketDistributionChart groupedBy="status" counts={byStatus} />
              </DashboardSection>
              <DashboardSection title="By priority">
                <TicketDistributionChart groupedBy="priority" counts={byPriority} />
              </DashboardSection>
            </>
          )}
        </LoadedSection>
      </div>
    </div>
  );
}
