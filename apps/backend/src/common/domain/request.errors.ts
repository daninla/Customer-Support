import { DomainError } from './domain-error.js';

export class RouteNotFoundError extends DomainError {
  readonly code = 'ROUTE_NOT_FOUND';

  constructor() {
    super('This address does not exist.');
  }
}

export class PayloadTooLargeError extends DomainError {
  readonly code = 'PAYLOAD_TOO_LARGE';

  constructor() {
    super('The request is too large.');
  }
}

export class UnsupportedMediaTypeError extends DomainError {
  readonly code = 'UNSUPPORTED_MEDIA_TYPE';

  constructor() {
    super('The format of the request is not supported.');
  }
}

export class TooManyRequestsError extends DomainError {
  readonly code = 'TOO_MANY_REQUESTS';

  constructor() {
    super('Too many attempts. Wait a minute and try again.');
  }
}
