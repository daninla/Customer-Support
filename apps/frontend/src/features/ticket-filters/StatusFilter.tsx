import { ticketStatusSchema, type TicketStatus } from '@support-desk/shared';
import { ChevronDownIcon } from 'lucide-react';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

interface StatusFilterProps {
  selectedStatuses: TicketStatus[];
  onChange: (statuses: TicketStatus[]) => void;
}

export function StatusFilter({ selectedStatuses, onChange }: StatusFilterProps) {
  const selectedLabels = selectedStatuses.map((status) => TICKET_STATUS_APPEARANCE[status].label);
  const summary =
    selectedLabels.length === 0
      ? 'All'
      : selectedLabels.length === 1
        ? selectedLabels[0]
        : `${selectedLabels.length} selected`;

  const toggleStatus = (toggledStatus: TicketStatus, isChecked: boolean) =>
    onChange(
      ticketStatusSchema.options.filter((status) =>
        status === toggledStatus ? isChecked : selectedStatuses.includes(status),
      ),
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="font-normal">
          Status: {summary}
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {ticketStatusSchema.options.map((status) => (
          <DropdownMenuCheckboxItem
            key={status}
            checked={selectedStatuses.includes(status)}
            onCheckedChange={(isChecked) => toggleStatus(status, isChecked)}
            // Keeps the menu open, so that several statuses can be ticked in one go.
            onSelect={(event) => event.preventDefault()}
          >
            {TICKET_STATUS_APPEARANCE[status].label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
