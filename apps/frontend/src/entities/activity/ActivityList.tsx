import type { ActivityEntryResponse } from '@support-desk/shared';
import { formatDateAndTime } from '@/shared/lib/format-date';
import { describeActivity, type TicketValueNames } from './describe-activity';

interface ActivityListProps {
  entries: ActivityEntryResponse[];
  valueNames: TicketValueNames;
}

export function ActivityList({ entries, valueNames }: ActivityListProps) {
  return (
    <ol className="flex flex-col gap-3 border-l pl-3">
      {entries.map((entry) => (
        <li key={entry.id} className="wrap-anywhere">
          <span className="font-medium">{entry.actor.name}</span>{' '}
          {describeActivity(entry, valueNames)}
          <time dateTime={entry.createdAt} className="block text-xs text-muted-foreground">
            {formatDateAndTime(entry.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}
