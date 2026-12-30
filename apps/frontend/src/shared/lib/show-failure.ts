import { toast } from 'sonner';
import { describeFailure } from '@/shared/api/api-error';

export function showFailure(failure: unknown) {
  toast.error(describeFailure(failure));
}
