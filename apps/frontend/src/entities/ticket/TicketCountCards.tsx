import { Link } from 'react-router';
import { Card, CardContent } from '@/shared/ui/card';

export interface TicketCount {
  label: string;
  ticketCount: number;
  /** The list that shows the counted tickets. */
  listAddress: string;
}

export function TicketCountCards({ counts }: { counts: TicketCount[] }) {
  return (
    <ul
      aria-label="Ticket numbers"
      className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-5"
    >
      {counts.map(({ label, ticketCount, listAddress }) => (
        <li key={label}>
          <Link
            to={listAddress}
            aria-label={`${label}: ${ticketCount}`}
            className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Card size="sm" className="hover:bg-muted">
              <CardContent>
                <div className="text-muted-foreground">{label}</div>
                <div className="text-2xl font-semibold tabular-nums">{ticketCount}</div>
              </CardContent>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
