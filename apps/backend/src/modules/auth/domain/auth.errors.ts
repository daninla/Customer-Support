import { DomainError } from '../../../common/domain/domain-error.js';

/** The same for an unknown email and a wrong password, so neither can be guessed. */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('The email or password is incorrect.');
  }
}
