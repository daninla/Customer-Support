import type { TicketTrendResponse } from '@support-desk/shared';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { formatUtcDay } from '@/shared/lib/format-date';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/shared/ui/chart';

// Resolved is dashed, so that the lines differ by more than their colour.
const RESOLVED_DASHES = '5 3';

/** A piece of the line itself, so that the legend shows which line is which. */
function LineSample({ color, dashes }: { color: string; dashes?: string }) {
  return (
    <svg viewBox="0 0 16 12" aria-hidden>
      <line x1="0" y1="6" x2="16" y2="6" stroke={color} strokeWidth={2} strokeDasharray={dashes} />
    </svg>
  );
}

const TREND_LINES = {
  createdCount: {
    label: 'Created',
    color: 'var(--status-open)',
    icon: () => <LineSample color="var(--status-open)" />,
  },
  resolvedCount: {
    label: 'Resolved',
    color: 'var(--status-resolved)',
    icon: () => <LineSample color="var(--status-resolved)" dashes={RESOLVED_DASHES} />,
  },
} satisfies ChartConfig;

function summarizeTrend(days: TicketTrendResponse): string {
  const totalCreated = days.reduce((total, day) => total + day.createdCount, 0);
  const totalResolved = days.reduce((total, day) => total + day.resolvedCount, 0);
  const firstDay = formatUtcDay(days[0]?.date ?? '');
  const lastDay = formatUtcDay(days.at(-1)?.date ?? '');
  return `${firstDay} to ${lastDay} (UTC): ${totalCreated} tickets created, ${totalResolved} resolved.`;
}

export function TicketTrendChart({ days }: { days: TicketTrendResponse }) {
  return (
    <figure>
      <figcaption className="sr-only">{summarizeTrend(days)}</figcaption>
      <ChartContainer config={TREND_LINES} className="aspect-auto h-64 w-full @4xl:h-80">
        <LineChart accessibilityLayer data={days} margin={{ top: 8, right: 16 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatUtcDay}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_label, payload) =>
                  formatUtcDay((payload[0]?.payload as { date: string }).date)
                }
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          {/* No entry animation: every resize restarts it and leaves the chart blank meanwhile. */}
          <Line
            dataKey="createdCount"
            stroke="var(--color-createdCount)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="resolvedCount"
            stroke="var(--color-resolvedCount)"
            strokeWidth={2}
            strokeDasharray={RESOLVED_DASHES}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartContainer>
    </figure>
  );
}
