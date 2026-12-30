import { Controller } from 'react-hook-form';
import { AgentsLoadFailedAlert } from '@/entities/user/AgentsLoadFailedAlert';
import { useSupportAgents } from '@/services/user.service';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import type { TicketFormControl } from './TicketForm';

// A select item cannot have an empty value.
const NOBODY = 'unassigned';

/** Render only for an Admin: the list of agents is refused to everybody else. */
export function AssigneeField({ control }: { control: TicketFormControl }) {
  const {
    data: supportAgents,
    error: agentsFailure,
    refetch: loadAgentsAgain,
  } = useSupportAgents();

  return (
    <Controller
      control={control}
      name="assigneeId"
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor="assigneeId">Assignee</FieldLabel>
          <Select
            value={field.value ?? NOBODY}
            onValueChange={(chosenId) => field.onChange(chosenId === NOBODY ? undefined : chosenId)}
          >
            <SelectTrigger id="assigneeId" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={NOBODY}>Unassigned</SelectItem>
              {supportAgents?.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {agentsFailure && !supportAgents && (
            <AgentsLoadFailedAlert failure={agentsFailure} onRetry={() => void loadAgentsAgain()} />
          )}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}
