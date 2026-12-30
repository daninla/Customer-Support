import { AgentsLoadFailedAlert } from '@/entities/user/AgentsLoadFailedAlert';
import { useSupportAgents } from '@/services/user.service';
import { FilterSelect } from './FilterSelect';

const ANY_ASSIGNEE = 'any';

interface AssigneeFilterProps {
  assigneeId: string | undefined;
  onChange: (assigneeId: string | undefined) => void;
}

export function AssigneeFilter({ assigneeId, onChange }: AssigneeFilterProps) {
  const {
    data: supportAgents,
    error: agentsFailure,
    refetch: loadAgentsAgain,
  } = useSupportAgents();
  // The address may name an agent before the list has arrived, or one it does not contain.
  const isChosenAgentMissing =
    assigneeId !== undefined &&
    assigneeId !== 'unassigned' &&
    !supportAgents?.some((agent) => agent.id === assigneeId);
  const options = [
    { value: ANY_ASSIGNEE, label: 'All assignees' },
    { value: 'unassigned', label: 'Unassigned' },
    ...(supportAgents ?? []).map((agent) => ({ value: agent.id, label: agent.name })),
    ...(isChosenAgentMissing ? [{ value: assigneeId, label: 'Selected agent' }] : []),
  ];

  return (
    <>
      <FilterSelect
        label="Assignee"
        value={assigneeId ?? ANY_ASSIGNEE}
        options={options}
        onChange={(value) => onChange(value === ANY_ASSIGNEE ? undefined : value)}
      />
      {agentsFailure && !supportAgents && (
        <AgentsLoadFailedAlert failure={agentsFailure} onRetry={() => void loadAgentsAgain()} />
      )}
    </>
  );
}
