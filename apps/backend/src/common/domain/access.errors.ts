import { DomainError } from './domain-error.js';

export class NotAuthenticatedError extends DomainError {
  readonly code = 'NOT_AUTHENTICATED';

  constructor() {
    super('Sign in to continue.');
  }
}

export class ActionNotAllowedError extends DomainError {
  readonly code = 'ACTION_NOT_ALLOWED';

  constructor() {
    super('You are not allowed to do this.');
  }
}
