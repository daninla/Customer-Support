import { Skeleton } from '@/shared/ui/skeleton';

const PLACEHOLDER_ROW_COUNT = 8;

export function TicketListSkeleton() {
  return (
    <div role="status" aria-label="Loading tickets" className="flex flex-col gap-2">
      {Array.from({ length: PLACEHOLDER_ROW_COUNT }, (_, rowIndex) => (
        <Skeleton key={rowIndex} className="h-20 w-full md:h-10" />
      ))}
    </div>
  );
}
