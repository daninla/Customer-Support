import type { ReactNode } from 'react';
import { describeFailure } from '@/shared/api/api-error';
import { LoadFailedAlert } from './LoadFailedAlert';
import { Skeleton } from './skeleton';

interface LoadedSectionProps<Loaded> {
  name: string;
  query: { data: Loaded | undefined; error: unknown; refetch: () => unknown };
  /** Shown instead of an empty list. */
  emptyText?: string;
  skeletonClassName?: string;
  children: (loaded: Loaded) => ReactNode;
}

/** The loading, error and empty states of one part of a page. */
export function LoadedSection<Loaded>({
  name,
  query: { data: loaded, error, refetch: loadAgain },
  emptyText,
  skeletonClassName = 'h-16',
  children,
}: LoadedSectionProps<Loaded>) {
  if (loaded === undefined) {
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
        <Skeleton className={`w-full ${skeletonClassName}`} />
      </div>
    );
  }

  if (emptyText && Array.isArray(loaded) && loaded.length === 0) {
    return <p className="text-muted-foreground">{emptyText}</p>;
  }

  return children(loaded);
}
