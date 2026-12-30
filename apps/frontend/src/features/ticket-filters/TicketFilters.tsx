import { ticketPrioritySchema } from '@support-desk/shared';
import { XIcon } from 'lucide-react';
import { TICKET_PRIORITY_APPEARANCE } from '@/entities/ticket/ticket-priority-appearance';
import { useCurrentUser } from '@/services/auth.service';
import { Button } from '@/shared/ui/button';
import { AssigneeFilter } from './AssigneeFilter';
import { FilterSelect } from './FilterSelect';
import { StatusFilter } from './StatusFilter';
import { TicketSearchInput } from './TicketSearchInput';
import { TicketSortSelect } from './TicketSortSelect';
import { useTicketListFilters } from './useTicketListFilters';

const ANY_PRIORITY = 'any';
const PRIORITY_OPTIONS = [
  { value: ANY_PRIORITY, label: 'All priorities' },
  ...ticketPrioritySchema.options.map((priority) => ({
    value: priority,
    label: TICKET_PRIORITY_APPEARANCE[priority].label,
  })),
];

export function TicketFilters() {
  const { filters, view, hasActiveFilters, changeFilters, clearFilters } = useTicketListFilters();
  const { data: currentUser } = useCurrentUser();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <TicketSearchInput
        appliedSearch={filters.search}
        onSearch={(search) => changeFilters({ search }, { shouldReplaceHistoryEntry: true })}
      />
      {view === 'table' && (
        <StatusFilter
          selectedStatuses={filters.status}
          onChange={(status) => changeFilters({ status })}
        />
      )}
      <FilterSelect
        label="Priority"
        value={filters.priority ?? ANY_PRIORITY}
        options={PRIORITY_OPTIONS}
        onChange={(value) =>
          changeFilters({ priority: ticketPrioritySchema.safeParse(value).data })
        }
      />
      {/* Agents choose between their tabs instead. */}
      {currentUser?.role === 'ADMIN' && (
        <AssigneeFilter
          assigneeId={filters.assigneeId}
          onChange={(assigneeId) => changeFilters({ assigneeId })}
        />
      )}
      <TicketSortSelect
        sortBy={filters.sortBy}
        sortDirection={filters.sortDirection}
        onChange={changeFilters}
      />
      {hasActiveFilters && (
        <Button variant="ghost" onClick={clearFilters}>
          <XIcon aria-hidden />
          Clear filters
        </Button>
      )}
    </div>
  );
}
