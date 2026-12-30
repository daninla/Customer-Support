import type { SortDirection, TicketSortField } from '@support-desk/shared';
import { FilterSelect } from './FilterSelect';

const SORT_OPTIONS: { sortBy: TicketSortField; sortDirection: SortDirection; label: string }[] = [
  { sortBy: 'createdAt', sortDirection: 'desc', label: 'Newest first' },
  { sortBy: 'createdAt', sortDirection: 'asc', label: 'Oldest first' },
  { sortBy: 'updatedAt', sortDirection: 'desc', label: 'Recently updated' },
  { sortBy: 'updatedAt', sortDirection: 'asc', label: 'Least recently updated' },
  { sortBy: 'priority', sortDirection: 'desc', label: 'Highest priority' },
  { sortBy: 'priority', sortDirection: 'asc', label: 'Lowest priority' },
  { sortBy: 'status', sortDirection: 'asc', label: 'Status: open to closed' },
  { sortBy: 'status', sortDirection: 'desc', label: 'Status: closed to open' },
  { sortBy: 'title', sortDirection: 'asc', label: 'Title: A to Z' },
  { sortBy: 'title', sortDirection: 'desc', label: 'Title: Z to A' },
];

interface TicketSortSelectProps {
  sortBy: TicketSortField;
  sortDirection: SortDirection;
  onChange: (sorting: { sortBy: TicketSortField; sortDirection: SortDirection }) => void;
}

export function TicketSortSelect({ sortBy, sortDirection, onChange }: TicketSortSelectProps) {
  return (
    <FilterSelect
      label="Sort by"
      value={`${sortBy}:${sortDirection}`}
      options={SORT_OPTIONS.map((option) => ({
        value: `${option.sortBy}:${option.sortDirection}`,
        label: option.label,
      }))}
      onChange={(value) => {
        const chosen = SORT_OPTIONS.find(
          (option) => `${option.sortBy}:${option.sortDirection}` === value,
        );
        if (chosen) onChange({ sortBy: chosen.sortBy, sortDirection: chosen.sortDirection });
      }}
    />
  );
}
