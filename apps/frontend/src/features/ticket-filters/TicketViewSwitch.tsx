import { KanbanIcon, TableIcon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import type { TicketListView } from './ticket-list-search-params';
import { useTicketListFilters } from './useTicketListFilters';

export function TicketViewSwitch() {
  const { view, changeFilters } = useTicketListFilters();

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      aria-label="View"
      value={view}
      // Pressing the current view again reports an empty value, which changes nothing.
      onValueChange={(chosenView) => {
        if (chosenView) changeFilters({ view: chosenView as TicketListView });
      }}
    >
      <ToggleGroupItem value="table">
        <TableIcon aria-hidden />
        Table
      </ToggleGroupItem>
      <ToggleGroupItem value="board">
        <KanbanIcon aria-hidden />
        Board
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
