import { Controller } from 'react-hook-form';
import { AgentsLoadFailedAlert } from '@/entities/user/AgentsLoadFailedAlert';
import { useSupportAgents } from '@/services/user.service';
import { Field, FieldError, FieldLabel } from '@/shared/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import type { TicketFormControl } from './TicketForm';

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
          <Select value={field.value ?? ''} onValueChange={field.onChange}>
            <SelectTrigger
              id="assigneeId"
              // Lets the form move focus here when nothing was chosen.
              ref={field.ref}
              aria-invalid={fieldState.invalid}
              className="w-full"
            >
              <SelectValue placeholder="Choose an assignee" />
            </SelectTrigger>
            <SelectContent position="popper">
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
