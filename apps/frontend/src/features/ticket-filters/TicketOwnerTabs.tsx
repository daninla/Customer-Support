import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import type { TicketOwnerTab } from './ticket-list-search-params';
import { useTicketListFilters } from './useTicketListFilters';

/** Wraps the list in the "My tickets" and "All tickets" tabs when the user has them. */
export function TicketOwnerTabs({ children }: { children: ReactNode }) {
  const { hasOwnerTabs, ownerTab, changeFilters } = useTicketListFilters();

  if (!hasOwnerTabs) return <>{children}</>;

  return (
    <Tabs value={ownerTab} onValueChange={(tab) => changeFilters({ tab: tab as TicketOwnerTab })}>
      <TabsList>
        <TabsTrigger value="mine">My tickets</TabsTrigger>
        <TabsTrigger value="all">All tickets</TabsTrigger>
      </TabsList>
      <TabsContent value={ownerTab} className="flex flex-col gap-4">
        {children}
      </TabsContent>
    </Tabs>
  );
}
