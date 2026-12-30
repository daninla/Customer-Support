import type { TicketDistributionResponse } from '@support-desk/shared';
import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/shared/ui/chart';
import { TICKET_PRIORITY_APPEARANCE } from './ticket-priority-appearance';
import { TICKET_STATUS_APPEARANCE } from './ticket-status-appearance';

const APPEARANCES = { status: TICKET_STATUS_APPEARANCE, priority: TICKET_PRIORITY_APPEARANCE };

type TicketDistributionChartProps =
  | { groupedBy: 'status'; counts: TicketDistributionResponse['byStatus'] }
  | { groupedBy: 'priority'; counts: TicketDistributionResponse['byPriority'] };

/** One horizontal bar per status or priority, each with its name and number. */
export function TicketDistributionChart({ groupedBy, counts }: TicketDistributionChartProps) {
  const bars = Object.entries(APPEARANCES[groupedBy]).map(([value, { label, chartColor }]) => ({
    label,
    ticketCount: (counts as Record<string, number>)[value] ?? 0,
    fill: chartColor,
  }));
  const summary = bars.map(({ label, ticketCount }) => `${label} ${ticketCount}`).join(', ');

  return (
    <figure>
      <figcaption className="sr-only">{`Tickets by ${groupedBy}: ${summary}.`}</figcaption>
      <ChartContainer
        config={{ ticketCount: { label: 'Tickets' } }}
        className="aspect-auto h-36 w-full"
      >
        <BarChart accessibilityLayer data={bars} layout="vertical" margin={{ right: 32 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="label" width={80} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="ticketCount" radius={4} isAnimationActive={false}>
            <LabelList dataKey="ticketCount" position="right" className="fill-foreground" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </figure>
  );
}
