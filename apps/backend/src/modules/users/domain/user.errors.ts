import { DomainError } from '../../../common/domain/domain-error.js';

export class UserNotFoundError extends DomainError {
  readonly code = 'USER_NOT_FOUND';

  constructor() {
    super('This user does not exist.');
  }
}

export class EmailAlreadyUsedError extends DomainError {
  readonly code = 'EMAIL_ALREADY_USED';

  constructor() {
    super('Another user already has this email.');
  }
}
