import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface TicketPaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onChangePage: (page: number) => void;
}

export function TicketPagination({
  page,
  totalPages,
  totalItems,
  onChangePage,
}: TicketPaginationProps) {
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground tabular-nums">
        {totalItems === 1 ? '1 ticket' : `${totalItems} tickets`}
      </span>
      <div className="flex items-center gap-2">
        <span className="tabular-nums">{`Page ${page} of ${totalPages}`}</span>
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onChangePage(page - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onChangePage(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </nav>
  );
}
