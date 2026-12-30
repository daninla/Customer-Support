import type { AgentWorkloadListResponse } from '@support-desk/shared';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

export function AgentWorkloadTable({ workload }: { workload: AgentWorkloadListResponse }) {
  return (
    <Table aria-label="Agent workload">
      <TableHeader>
        <TableRow>
          <TableHead>Agent</TableHead>
          <TableHead className="text-right">Active tickets</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {workload.map(({ agent, activeTicketCount }) => (
          <TableRow key={agent.id}>
            <TableCell className="whitespace-normal">
              <div className="font-medium">{agent.name}</div>
              <div className="wrap-anywhere text-muted-foreground">{agent.email}</div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{activeTicketCount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
