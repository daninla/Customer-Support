import type { ActivityEntryResponse } from '@support-desk/shared';
import type { ReactNode } from 'react';
import { formatDateAndTime } from '@/shared/lib/format-date';
import { describeActivity, type TicketValueNames } from './describe-activity';

interface ActivityListProps<Entry extends ActivityEntryResponse> {
  entries: Entry[];
  valueNames: TicketValueNames;
  /** Says what an entry is about, for a list that covers more than one ticket. */
  renderSubject?: (entry: Entry) => ReactNode;
}

export function ActivityList<Entry extends ActivityEntryResponse>({
  entries,
  valueNames,
  renderSubject,
}: ActivityListProps<Entry>) {
  return (
    <ol className="flex flex-col gap-3 border-l pl-3">
      {entries.map((entry) => (
        <li key={entry.id} className="wrap-anywhere">
          <span className="font-medium">{entry.actor.name}</span>{' '}
          {describeActivity(entry, valueNames)}
          {renderSubject && <div>{renderSubject(entry)}</div>}
          <time dateTime={entry.createdAt} className="block text-xs text-muted-foreground">
            {formatDateAndTime(entry.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}
