import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from './authenticated-request.js';
import { NotAuthenticatedError } from './domain/access.errors.js';
import type { CurrentUser } from './domain/current-user.js';

export const SignedInUser = createParamDecorator(
  (_options: unknown, context: ExecutionContext): CurrentUser => {
    const { currentUser } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!currentUser) throw new NotAuthenticatedError();
    return currentUser;
  },
);
