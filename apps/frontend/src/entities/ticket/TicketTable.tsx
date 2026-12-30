import type { SortDirection, TicketListItemResponse, TicketSortField } from '@support-desk/shared';
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Link } from 'react-router';
import { formatDate } from '@/shared/lib/format-date';
import { Button } from '@/shared/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { formatTicketNumber } from './ticket-number';
import { TicketPriorityLabel } from './TicketPriorityLabel';
import { TicketStatusBadge } from './TicketStatusBadge';

// Sorting and paging happen on the server, so the table needs no optional features.
const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, TicketListItemResponse>();

const columns = columnHelper.columns([
  columnHelper.accessor('number', {
    header: 'Number',
    cell: ({ row }) => (
      <span className="text-muted-foreground tabular-nums">
        {formatTicketNumber(row.original.number)}
      </span>
    ),
  }),
  columnHelper.accessor('title', {
    header: 'Title',
    cell: ({ row }) => (
      <div className="min-w-40 leading-4 whitespace-normal">
        <Link
          to={`/tickets/${row.original.id}`}
          className="rounded-sm font-medium wrap-anywhere underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
        >
          {row.original.title}
        </Link>
        <div className="text-xs text-muted-foreground">{row.original.customerName}</div>
      </div>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: ({ row }) => <TicketStatusBadge status={row.original.status} />,
  }),
  columnHelper.accessor('priority', {
    header: 'Priority',
    cell: ({ row }) => <TicketPriorityLabel priority={row.original.priority} />,
  }),
  columnHelper.accessor('assignee', {
    header: 'Assignee',
    cell: ({ row }) =>
      row.original.assignee?.name ?? <span className="text-muted-foreground">Unassigned</span>,
  }),
  columnHelper.accessor('createdAt', {
    header: 'Created',
    cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.createdAt)}</span>,
  }),
  columnHelper.accessor('updatedAt', {
    header: 'Updated',
    cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.updatedAt)}</span>,
  }),
]);

const SORT_FIELD_BY_COLUMN: Partial<Record<string, TicketSortField>> = {
  title: 'title',
  status: 'status',
  priority: 'priority',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
};

// The table drops its least important columns when the space beside the sidebar is narrow.
const RESPONSIVE_CLASS_BY_COLUMN: Partial<Record<string, string>> = {
  assignee: 'hidden @2xl:table-cell',
  createdAt: 'hidden @3xl:table-cell',
  updatedAt: 'hidden @3xl:table-cell',
};

interface TicketTableProps {
  tickets: TicketListItemResponse[];
  sortBy: TicketSortField;
  sortDirection: SortDirection;
  onSortByColumn: (sortField: TicketSortField) => void;
}

export function TicketTable({ tickets, sortBy, sortDirection, onSortByColumn }: TicketTableProps) {
  const table = useTable({ features, columns, data: tickets });
  const SortedIcon = sortDirection === 'asc' ? ArrowUpIcon : ArrowDownIcon;

  return (
    <Table className="text-[0.8125rem]">
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              const sortField = SORT_FIELD_BY_COLUMN[header.column.id];
              const isSorted = sortField === sortBy;
              const ariaSort = sortDirection === 'asc' ? 'ascending' : 'descending';

              return (
                <TableHead
                  key={header.id}
                  className={RESPONSIVE_CLASS_BY_COLUMN[header.column.id]}
                  aria-sort={isSorted ? ariaSort : undefined}
                >
                  {sortField ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-2.5"
                      onClick={() => onSortByColumn(sortField)}
                    >
                      <table.FlexRender header={header} />
                      {isSorted ? (
                        <SortedIcon aria-hidden />
                      ) : (
                        <ChevronsUpDownIcon className="text-muted-foreground" aria-hidden />
                      )}
                    </Button>
                  ) : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.original.id} className="h-10">
            {row.getAllCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={`py-1 ${RESPONSIVE_CLASS_BY_COLUMN[cell.column.id] ?? ''}`}
              >
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
