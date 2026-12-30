import type { ReactNode } from 'react';
import { describeFailure } from '@/shared/api/api-error';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';
import { Skeleton } from '@/shared/ui/skeleton';

interface LoadedSectionProps<Entry> {
  name: string;
  query: { data: Entry[] | undefined; error: unknown; refetch: () => unknown };
  emptyText: string;
  children: (entries: Entry[]) => ReactNode;
}

/** The loading, error and empty states shared by the comments and the history of a ticket. */
export function LoadedSection<Entry>({
  name,
  query: { data: entries, error, refetch: loadAgain },
  emptyText,
  children,
}: LoadedSectionProps<Entry>) {
  if (!entries) {
    if (error) {
      return (
        <LoadFailedAlert
          title={`Could not load the ${name}`}
          description={describeFailure(error)}
          onRetry={() => void loadAgain()}
        />
      );
    }
    return (
      <div role="status" aria-label={`Loading ${name}`}>
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (entries.length === 0) return <p className="text-muted-foreground">{emptyText}</p>;

  return children(entries);
}
