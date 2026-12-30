import type { TicketResponse } from '@support-desk/shared';
import { AgentsLoadFailedAlert } from '@/entities/user/AgentsLoadFailedAlert';
import { useAssignTicket } from '@/services/ticket.service';
import { useSupportAgents } from '@/services/user.service';
import { showFailure } from '@/shared/lib/show-failure';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

// A select item cannot have an empty value.
const NOBODY = 'unassigned';

/** Render only for those who may assign: the list of agents is refused to everybody else. */
export function AssigneeSelect({ ticket }: { ticket: TicketResponse }) {
  const {
    data: supportAgents,
    error: agentsFailure,
    refetch: loadAgentsAgain,
  } = useSupportAgents();
  const { mutateAsync: assignTicket, isPending } = useAssignTicket(ticket.id);
  const { assignee } = ticket;
  // The current assignee is named even before the list of agents has arrived.
  const isAssigneeMissing = assignee && !supportAgents?.some((agent) => agent.id === assignee.id);
  const choices = isAssigneeMissing ? [assignee, ...(supportAgents ?? [])] : (supportAgents ?? []);

  return (
    <div className="flex flex-col gap-2">
      <Select
        value={assignee?.id ?? NOBODY}
        disabled={isPending}
        onValueChange={(chosenId) =>
          void assignTicket(chosenId === NOBODY ? null : chosenId).catch(showFailure)
        }
      >
        <SelectTrigger aria-label="Assignee" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value={NOBODY}>Unassigned</SelectItem>
          {choices.map((agent) => (
            <SelectItem key={agent.id} value={agent.id}>
              {agent.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {agentsFailure && !supportAgents && (
        <AgentsLoadFailedAlert failure={agentsFailure} onRetry={() => void loadAgentsAgain()} />
      )}
    </div>
  );
}
