import { describeFailure } from '@/shared/api/api-error';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';

interface AgentsLoadFailedAlertProps {
  failure: unknown;
  onRetry: () => void;
}

export function AgentsLoadFailedAlert({ failure, onRetry }: AgentsLoadFailedAlertProps) {
  return (
    <LoadFailedAlert
      title="Could not load the agents"
      description={describeFailure(failure)}
      onRetry={onRetry}
    />
  );
}
